import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { validateBooking } from "@/lib/booking";
import { handleBook, handleSlots, type BookEnv } from "@/worker/book";
import { forgetSlots, workingDays } from "@/worker/cal";

const ORIGIN = "https://khsdigital.com";
// Thursday 17 December 2026, 08:00 in Barcelona (07:00 UTC)
const NOW = Date.UTC(2026, 11, 17, 7, 0);
const now = () => NOW;
const SLOT = "2026-12-18T09:00:00.000Z"; // Friday, 10:00 in Barcelona
const visitor = { name: "Ada Lovelace", email: "ada@example.com", topic: "A custody integration.", start: SLOT, timeZone: "Europe/London", language: "fr", turnstileToken: "token-123" };
const env: BookEnv = { CAL_API_KEY: "cal_test_key", CAL_EVENT_TYPE_ID: "123", TURNSTILE_SECRET_KEY: "secret" };

// What Cal.com answers with format=range: each slot has its start and its end (30 minutes here), in Barcelona time.
const slot = (date: string, time: string, minutes = 30) => {
  const start = new Date(`${date}T${time}:00.000+01:00`);
  const local = (d: Date) => new Date(d.getTime() + 36e5).toISOString().replace("Z", "+01:00");
  return { start: local(start), end: local(new Date(start.getTime() + minutes * 6e4)) };
};
const calSlots = {
  status: "success",
  data: {
    "2026-12-17": [slot("2026-12-17", "08:30"), slot("2026-12-17", "16:00"), slot("2026-12-17", "16:30"), slot("2026-12-17", "16:45"), slot("2026-12-17", "17:00")],
    "2026-12-18": [slot("2026-12-18", "10:00"), slot("2026-12-18", "10:30")],
    "2026-12-19": [slot("2026-12-19", "10:00")], // a Saturday: never offered
    "2026-12-21": [slot("2026-12-21", "09:00")],
  },
};

type Call = { url: string; init: RequestInit };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

/** A stand-in for the network: Turnstile, then Cal.com's two endpoints. */
function network(opts: { human?: unknown; slots?: () => Response; booking?: () => Response } = {}) {
  const calls: Call[] = [];
  const fetchImpl = vi.fn(async (url: string, init: RequestInit = {}) => {
    calls.push({ url, init });
    if (url.includes("siteverify")) return json({ success: opts.human ?? true });
    if (url.includes("/v2/slots")) return opts.slots ? opts.slots() : json(calSlots);
    if (url.includes("/v2/bookings")) return opts.booking ? opts.booking() : json({ status: "success", data: { uid: "b1", attendees: [{ email: "ada@example.com" }] } }, 201);
    throw new Error(`unexpected request to ${url}`);
  });
  const to = (part: string) => calls.filter((c) => c.url.includes(part));
  return { fetchImpl, calls, to };
}

const get = () => new Request(`${ORIGIN}/api/slots`);
const post = (body: unknown = visitor, origin: string | null = ORIGIN) => {
  const headers = new Headers({ "content-type": "application/json", "cf-connecting-ip": "203.0.113.9" });
  if (origin) headers.set("origin", origin);
  return new Request(`${ORIGIN}/api/book`, { method: "POST", headers, body: JSON.stringify(body) });
};
const read = async (r: Response) => (await r.json()) as { ok: boolean; error?: string; days?: { at: string; slots: string[] }[]; fields?: string[] };

let error: ReturnType<typeof vi.spyOn>;
beforeEach(() => { forgetSlots(); error = vi.spyOn(console, "error").mockImplementation(() => {}); });
afterEach(() => vi.restoreAllMocks());

describe("working days", () => {
  it("lists today and the next working days in Barcelona, skipping the weekend", () => {
    expect(workingDays(NOW).map((d) => `${d.m}-${d.d}`)).toEqual(["12-17", "12-18", "12-21", "12-22", "12-23"]);
  });
  it("starts on Monday when today is a Saturday", () => {
    expect(workingDays(Date.UTC(2026, 11, 19, 12)).map((d) => d.d)).toEqual([21, 22, 23, 24, 25]);
  });
});

describe("GET /api/slots", () => {
  it("returns a clear 503 without the key, and never calls Cal.com", async () => {
    const net = network();
    for (const broken of [{ ...env, CAL_API_KEY: "" }, { ...env, CAL_API_KEY: undefined }, { ...env, CAL_EVENT_TYPE_ID: "" }, { ...env, CAL_EVENT_TYPE_ID: "abc" }]) {
      const r = await handleSlots(get(), broken, net.fetchImpl, now);
      expect(r.status).toBe(503);
      expect(await read(r)).toEqual({ ok: false, error: "not_configured" });
    }
    expect(net.fetchImpl).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalled();
  });

  it("only allows GET", async () => {
    const r = await handleSlots(new Request(`${ORIGIN}/api/slots`, { method: "POST" }), env, network().fetchImpl, now);
    expect(r.status).toBe(405);
  });

  it("asks Cal.com's slots endpoint for the event type and the five working days", async () => {
    const net = network();
    await handleSlots(get(), env, net.fetchImpl, now);
    const [call] = net.to("/v2/slots");
    const url = new URL(call!.url);
    expect(url.origin + url.pathname).toBe("https://api.cal.com/v2/slots");
    expect(Object.fromEntries(url.searchParams)).toEqual({ eventTypeId: "123", start: "2026-12-17", end: "2026-12-23", timeZone: "Europe/Madrid", format: "range" });
    const headers = new Headers(call!.init.headers);
    expect(headers.get("cal-api-version")).toBe("2024-09-04");
    expect(headers.get("authorization")).toBe("Bearer cal_test_key");
  });

  it("returns one entry per working day, in UTC, with only weekday calls that start and end between 9:00 and 17:00 in Barcelona and are still to come", async () => {
    const r = await handleSlots(get(), env, network().fetchImpl, now);
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toBe("no-store");
    const { days } = await read(r);
    expect(days).toEqual([
      // 08:30 is before 9:00; 16:45 and 17:00 would end after 17:00; 16:30 is the last 30-minute call that fits
      { at: "2026-12-17T11:00:00.000Z", slots: ["2026-12-17T15:00:00.000Z", "2026-12-17T15:30:00.000Z"] },
      { at: "2026-12-18T11:00:00.000Z", slots: ["2026-12-18T09:00:00.000Z", "2026-12-18T09:30:00.000Z"] },
      { at: "2026-12-21T11:00:00.000Z", slots: ["2026-12-21T08:00:00.000Z"] },
      { at: "2026-12-22T11:00:00.000Z", slots: [] },
      { at: "2026-12-23T11:00:00.000Z", slots: [] },
    ]);
  });

  it("takes the length of a call from Cal.com's answer, not from the code", async () => {
    const quarter = { status: "success", data: { "2026-12-17": [slot("2026-12-17", "16:30", 15), slot("2026-12-17", "16:45", 15), slot("2026-12-17", "17:00", 15)] } };
    const r = await handleSlots(get(), env, network({ slots: () => json(quarter) }).fetchImpl, now);
    expect((await read(r)).days![0]!.slots).toEqual(["2026-12-17T15:30:00.000Z", "2026-12-17T15:45:00.000Z"]);
    forgetSlots();
    const hour = { status: "success", data: { "2026-12-17": [slot("2026-12-17", "16:00", 60), slot("2026-12-17", "16:30", 60)] } };
    const r2 = await handleSlots(get(), env, network({ slots: () => json(hour) }).fetchImpl, now);
    expect((await read(r2)).days![0]!.slots).toEqual(["2026-12-17T15:00:00.000Z"]);
  });

  it("refuses an answer whose slots have no end, rather than guessing the length", async () => {
    for (const data of [{ "2026-12-18": [{ start: "2026-12-18T10:00:00.000+01:00" }] }, { "2026-12-18": ["2026-12-18T10:00:00.000+01:00"] }, { "2026-12-18": "soon" }]) {
      forgetSlots();
      const r = await handleSlots(get(), env, network({ slots: () => json({ status: "success", data }) }).fetchImpl, now);
      expect(r.status).toBe(502);
    }
  });

  it("remembers the answer for 60 seconds at most", async () => {
    const net = network();
    let t = NOW;
    await handleSlots(get(), env, net.fetchImpl, () => t);
    t += 59_000; await handleSlots(get(), env, net.fetchImpl, () => t);
    expect(net.to("/v2/slots")).toHaveLength(1);
    t += 2_000; await handleSlots(get(), env, net.fetchImpl, () => t);
    expect(net.to("/v2/slots")).toHaveLength(2);
  });

  it("fails closed when Cal.com does: a 502, never made-up times", async () => {
    for (const slots of [() => json({ status: "error" }, 401), () => json({ status: "error", data: {} }), () => json({ status: "success" }), () => { throw new Error("network down"); }]) {
      forgetSlots();
      const r = await handleSlots(get(), env, network({ slots }).fetchImpl, now);
      expect(r.status).toBe(502);
      expect(await read(r)).toEqual({ ok: false, error: "upstream_failed" });
    }
  });
});

describe("POST /api/book", () => {
  it("only allows POST, from this site", async () => {
    const net = network();
    expect((await handleBook(new Request(`${ORIGIN}/api/book`), env, net.fetchImpl, now)).status).toBe(405);
    expect((await handleBook(post(visitor, "https://evil.example"), env, net.fetchImpl, now)).status).toBe(403);
    expect((await handleBook(post(visitor, null), env, net.fetchImpl, now)).status).toBe(403);
    expect(net.fetchImpl).not.toHaveBeenCalled();
  });

  it("returns a clear 503 when the key or the Turnstile secret is missing, and books nothing", async () => {
    const net = network();
    for (const broken of [{ ...env, CAL_API_KEY: undefined }, { ...env, TURNSTILE_SECRET_KEY: "" }, { ...env, CAL_EVENT_TYPE_ID: undefined }]) {
      const r = await handleBook(post(), broken, net.fetchImpl, now);
      expect(r.status).toBe(503);
      expect(await read(r)).toEqual({ ok: false, error: "not_configured" });
    }
    expect(net.fetchImpl).not.toHaveBeenCalled();
  });

  it("verifies Turnstile first: a missing or failed check stops before any field is read or Cal.com is called", async () => {
    const { turnstileToken: _t, ...noToken } = visitor;
    const a = network();
    expect((await handleBook(post(noToken), env, a.fetchImpl, now)).status).toBe(403);
    expect(a.fetchImpl).not.toHaveBeenCalled();
    const b = network({ human: false });
    expect((await handleBook(post({ ...visitor, email: "bad" }), env, b.fetchImpl, now)).status).toBe(403);
    expect(b.to("api.cal.com")).toHaveLength(0);
  });

  it("returns 503 when Turnstile cannot be reached", async () => {
    const fetchImpl = vi.fn(async () => { throw new Error("network down"); });
    const r = await handleBook(post(), env, fetchImpl, now);
    expect(r.status).toBe(503);
    expect(await read(r)).toEqual({ ok: false, error: "turnstile_unavailable" });
  });

  it("rejects invalid fields with their names, and books nothing", async () => {
    const net = network();
    const r = await handleBook(post({ ...visitor, name: " ", email: "ada@", start: "tomorrow at ten", timeZone: "Mars/Olympus", language: "de", extra: 1 }), env, net.fetchImpl, now);
    expect(r.status).toBe(422);
    expect((await read(r)).fields).toEqual(["extra"]);
    const r2 = await handleBook(post({ ...visitor, name: " ", email: "ada@", start: "tomorrow at ten", timeZone: "Mars/Olympus", language: "de" }), env, net.fetchImpl, now);
    expect((await read(r2)).fields).toEqual(["name", "email", "start", "timeZone", "language"]);
    expect(net.to("api.cal.com")).toHaveLength(0);
  });

  it("refuses a start time that is not one of the slots on offer", async () => {
    for (const start of ["2026-12-18T09:15:00.000Z", "2026-12-19T09:00:00.000Z", "2026-12-17T07:30:00.000Z", "2027-01-15T09:00:00.000Z"]) {
      const net = network();
      const r = await handleBook(post({ ...visitor, start }), env, net.fetchImpl, now);
      expect(r.status, start).toBe(409);
      expect(await read(r)).toEqual({ ok: false, error: "slot_unavailable" });
      expect(net.to("/v2/bookings")).toHaveLength(0);
    }
  });

  it("creates the booking through Cal.com with the visitor's time zone and language", async () => {
    const net = network();
    const r = await handleBook(post(), env, net.fetchImpl, now);
    expect(r.status).toBe(201);
    expect(await read(r)).toEqual({ ok: true });
    const [call] = net.to("/v2/bookings");
    expect(call!.url).toBe("https://api.cal.com/v2/bookings");
    expect(call!.init.method).toBe("POST");
    const headers = new Headers(call!.init.headers);
    expect(headers.get("cal-api-version")).toBe("2026-02-25");
    expect(headers.get("authorization")).toBe("Bearer cal_test_key");
    expect(JSON.parse(String(call!.init.body))).toEqual({
      start: SLOT,
      eventTypeId: 123,
      attendee: { name: "Ada Lovelace", email: "ada@example.com", timeZone: "Europe/London", language: "fr" },
      bookingFieldsResponses: { notes: "A custody integration." },
    });
    // the order: Turnstile, then the slots, then the booking
    expect(net.calls.map((c) => new URL(c.url).pathname)).toEqual(["/turnstile/v0/siteverify", "/v2/slots", "/v2/bookings"]);
  });

  it("leaves the note out when there is none", async () => {
    const net = network();
    const { topic: _topic, ...noTopic } = visitor;
    expect((await handleBook(post(noTopic), env, net.fetchImpl, now)).status).toBe(201);
    expect(JSON.parse(String(net.to("/v2/bookings")[0]!.init.body))).not.toHaveProperty("bookingFieldsResponses");
  });

  it("asks for the slots again after a booking, so the time just taken is not offered twice", async () => {
    const net = network();
    await handleSlots(get(), env, net.fetchImpl, now);
    await handleBook(post(), env, net.fetchImpl, now);
    await handleSlots(get(), env, net.fetchImpl, now);
    expect(net.to("/v2/slots")).toHaveLength(2);
  });

  it("says the slot is gone when Cal.com refuses and it is no longer on offer", async () => {
    let asked = 0;
    const net = network({
      slots: () => json(asked++ ? { status: "success", data: { "2026-12-18": [slot("2026-12-18", "10:30")] } } : calSlots),
      booking: () => json({ status: "error", error: { message: "no_available_users_found_error" } }, 400),
    });
    const r = await handleBook(post(), env, net.fetchImpl, now);
    expect(r.status).toBe(409);
    expect(await read(r)).toEqual({ ok: false, error: "slot_unavailable" });
  });

  it("never fakes a booking: any other failure is a 502", async () => {
    for (const booking of [() => json({ status: "error" }, 500), () => json({ status: "error" }, 201), () => { throw new Error("connection reset"); }]) {
      forgetSlots();
      const r = await handleBook(post(), env, network({ booking }).fetchImpl, now);
      expect(r.status).toBe(502);
      expect(await read(r)).toEqual({ ok: false, error: "upstream_failed" });
    }
    expect(error).toHaveBeenCalled();
  });

  it("logs nothing about the visitor and never the key, whatever happens", async () => {
    await handleBook(post(), env, network().fetchImpl, now);
    await handleBook(post({ ...visitor, email: "ada@" }), env, network().fetchImpl, now);
    await handleBook(post(), env, network({ human: false }).fetchImpl, now);
    forgetSlots();
    await handleBook(post(), env, network({ booking: () => json({ status: "error", error: { message: "ada@example.com Ada Lovelace" } }, 400) }).fetchImpl, now);
    await handleBook(post(), { ...env, CAL_API_KEY: "" }, network().fetchImpl, now);
    expect(error).toHaveBeenCalled();
    const logged = JSON.stringify(error.mock.calls);
    for (const secret of ["Ada", "Lovelace", "ada@", "custody", "Europe/London", "203.0.113.9", "cal_test_key", "token-123"]) expect(logged).not.toContain(secret);
  });
});

describe("validateBooking", () => {
  it("accepts a complete request and trims it", () => {
    const r = validateBooking({ ...visitor, name: "  Ada Lovelace " });
    expect(r).toEqual({ ok: true, value: visitor });
  });
  it("treats the note as optional and limits its length", () => {
    const { topic: _t, ...rest } = visitor;
    expect(validateBooking(rest)).toMatchObject({ ok: true, value: { topic: "" } });
    expect(validateBooking({ ...visitor, topic: "a".repeat(501) })).toMatchObject({ ok: false, errors: ["topic"] });
  });
  it("rejects anything that is not an object, and line breaks in one-line fields", () => {
    for (const raw of [null, undefined, "x", 1, [], true]) expect(validateBooking(raw).ok).toBe(false);
    expect(validateBooking({ ...visitor, name: "Ada\r\nBcc: x@example.com" })).toMatchObject({ ok: false, errors: ["name"] });
  });
  it("only takes an instant in UTC as the start, the way /api/slots gives it", () => {
    for (const start of ["2026-12-18T10:00:00+01:00", "2026-12-18", "2026-13-40T09:00:00.000Z", 1, null]) expect(validateBooking({ ...visitor, start }), String(start)).toMatchObject({ ok: false, errors: ["start"] });
  });
});
