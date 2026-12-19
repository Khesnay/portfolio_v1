// Cal.com is the booking engine. Only this Worker talks to it; the visitor's browser never does.
// Endpoints, headers and fields follow Cal.com's API v2 reference as read on 19 December 2026:
//   GET  /v2/slots     cal-api-version 2024-09-04   free slots of an event type
//   POST /v2/bookings  cal-api-version 2026-02-25   create a booking; start is in UTC
// The event type comes from configuration (CAL_EVENT_TYPE_ID); the key is a Worker secret (CAL_API_KEY).
import type { BookingFields } from "../lib/booking";
import type { Fetch } from "./http";

export type CalEnv = { CAL_API_KEY?: string; CAL_EVENT_TYPE_ID?: string };

const API = "https://api.cal.com/v2";
const SLOTS_VERSION = "2024-09-04";
const BOOKINGS_VERSION = "2026-02-25";

/**
 * The offer the site makes (BOOK in the prototype): the next five working days, 9:00 to 17:00 in Barcelona.
 * The length of a call and the minimum notice are the event type's own: Cal.com gives each slot's start and end
 * (format=range) and leaves out the slots that are too soon, so neither is written down here.
 */
export const BOOK = { tz: "Europe/Madrid", start: 9, end: 17, days: 5 } as const;

/** Slots are remembered for at most this long, so a burst of visitors is one call to Cal.com. */
const MEMO_MS = 60_000;

export type Day = { at: string; slots: string[] };

type Ymd = { y: number; m: number; d: number };

function madridParts(d: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: BOOK.tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short" }).formatToParts(d);
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  return { y: Number(p.year), m: Number(p.month), d: Number(p.day), hour: Number(p.hour), minute: Number(p.minute), weekday: p.weekday ?? "" };
}

/** The instant of a Barcelona wall-clock time on a Barcelona date. */
function madridToDate({ y, m, d }: Ymd, h: number, mi: number): Date {
  let t = Date.UTC(y, m - 1, d, h, mi);
  for (let i = 0; i < 2; i++) {
    const p = madridParts(new Date(t));
    const off = Date.UTC(p.y, p.m - 1, p.d, p.hour, p.minute) - t;
    t = Date.UTC(y, m - 1, d, h, mi) - off;
  }
  return new Date(t);
}

const iso = ({ y, m, d }: Ymd) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/** Today and the following working days in Barcelona, weekends skipped. */
export function workingDays(now: number): Ymd[] {
  const out: Ymd[] = [];
  for (let i = 0, cur = now; out.length < BOOK.days && i < 14; i++, cur += 864e5) {
    const p = madridParts(new Date(cur));
    if (p.weekday !== "Sat" && p.weekday !== "Sun") out.push({ y: p.y, m: p.m, d: p.d });
  }
  return out;
}

const headers = (key: string, version: string) => ({ authorization: `Bearer ${key}`, "cal-api-version": version, "content-type": "application/json" });

export class CalError extends Error {
  constructor(what: string, readonly status: number) { super(`${what}: Cal.com returned ${status}`); }
}

let memo: { key: string; until: number; days: Day[] } | null = null;

/** Forgets the remembered slots, so the next request asks Cal.com again. */
export const forgetSlots = () => { memo = null; };

/**
 * Free slots of the event type for the next five working days, as instants in UTC, one entry per day.
 * A day with nothing free is still listed, with no slots. Only weekday calls that start and end inside the offered
 * hours are kept, so the page never shows a time its own copy rules out.
 */
export async function freeSlots(env: Required<CalEnv>, fetchImpl: Fetch, now: number): Promise<Day[]> {
  const days = workingDays(now);
  const first = days[0], last = days[days.length - 1];
  if (!first || !last) return [];
  const key = `${env.CAL_EVENT_TYPE_ID}|${iso(first)}`;
  if (memo && memo.key === key && memo.until > now) return memo.days;

  const query = new URLSearchParams({ eventTypeId: env.CAL_EVENT_TYPE_ID, start: iso(first), end: iso(last), timeZone: BOOK.tz, format: "range" });
  const res = await fetchImpl(`${API}/slots?${query}`, { method: "GET", headers: headers(env.CAL_API_KEY, SLOTS_VERSION) });
  if (!res.ok) throw new CalError("slots", res.status);
  const body = (await res.json()) as { status?: unknown; data?: unknown };
  if (body.status !== "success" || typeof body.data !== "object" || body.data === null) throw new CalError("slots", 502);

  // data is keyed by date; each entry is { start, end }. An entry without both is not a slot this code can vouch for:
  // the answer is refused as a whole, rather than guessing how long the call is.
  const calls: { start: number; end: number }[] = [];
  for (const list of Object.values(body.data as Record<string, unknown>)) {
    if (!Array.isArray(list)) throw new CalError("slots", 502);
    for (const item of list) {
      const { start, end } = (typeof item === "object" && item !== null ? item : {}) as { start?: unknown; end?: unknown };
      const s = typeof start === "string" ? Date.parse(start) : NaN, e = typeof end === "string" ? Date.parse(end) : NaN;
      if (Number.isNaN(s) || Number.isNaN(e) || e <= s) throw new CalError("slots", 502);
      calls.push({ start: s, end: e });
    }
  }
  calls.sort((a, b) => a.start - b.start);

  const out = days.map((day) => {
    const from = madridToDate(day, BOOK.start, 0).getTime(), to = madridToDate(day, BOOK.end, 0).getTime();
    const slots = [...new Set(calls.filter((c) => c.start >= from && c.end <= to && c.start > now).map((c) => c.start))].map((t) => new Date(t).toISOString());
    return { at: madridToDate(day, 12, 0).toISOString(), slots };
  });
  memo = { key, until: now + MEMO_MS, days: out };
  return out;
}

/** Creates the booking. Cal.com sends the calendar invite with the video link, in the visitor's language and time zone. */
export async function createBooking(env: Required<CalEnv>, b: BookingFields, fetchImpl: Fetch): Promise<void> {
  const res = await fetchImpl(`${API}/bookings`, {
    method: "POST",
    headers: headers(env.CAL_API_KEY, BOOKINGS_VERSION),
    body: JSON.stringify({
      start: b.start,
      eventTypeId: Number(env.CAL_EVENT_TYPE_ID),
      attendee: { name: b.name, email: b.email, timeZone: b.timeZone, language: b.language },
      ...(b.topic ? { bookingFieldsResponses: { notes: b.topic } } : {}),
    }),
  });
  // the reply can repeat the visitor's details, so only its status is ever read or logged
  if (!res.ok) throw new CalError("booking", res.status);
  const body = (await res.json()) as { status?: unknown };
  if (body.status !== "success") throw new CalError("booking", 502);
}
