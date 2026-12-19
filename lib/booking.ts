// Call booking: what the browser and the Worker agree on. The Worker's check is the one that counts.
import { CONTROL, CONTROL_EXCEPT_NEWLINES, EMAIL, isRecord, TOKEN_MAX, type Result } from "./validation";

export type BookingFields = { name: string; email: string; topic: string; start: string; timeZone: string; language: "en" | "fr" | "es" };

/** Maximum length of each field, in characters, after trimming. */
export const BOOK_LIMITS = { name: 120, email: 254, topic: 500 } as const;

const LANGUAGES = new Set(["en", "fr", "es"]);
const ALLOWED = new Set(["name", "email", "topic", "start", "timeZone", "language", "turnstileToken"]);
// an instant in UTC, as /api/slots gives it: 2026-12-21T08:00:00.000Z
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const isTimeZone = (zone: string) => {
  try { new Intl.DateTimeFormat("en-GB", { timeZone: zone }); return true; } catch { return false; }
};

/** Checks a booking request body: the fields plus the Turnstile token, and nothing else. Fails closed. */
export function validateBooking(raw: unknown): Result<BookingFields & { turnstileToken: string }> {
  if (!isRecord(raw)) return { ok: false, errors: ["body"] };
  const unknown = Object.keys(raw).filter((k) => !ALLOWED.has(k));
  if (unknown.length > 0) return { ok: false, errors: unknown };
  const errors: string[] = [];
  const str = (k: string) => (typeof raw[k] === "string" ? (raw[k] as string).trim() : null);

  const token = raw.turnstileToken;
  if (typeof token !== "string" || token.length === 0 || token.length > TOKEN_MAX) errors.push("turnstileToken");
  const name = str("name");
  if (name === null || name.length === 0 || name.length > BOOK_LIMITS.name || CONTROL.test(name)) errors.push("name");
  const email = str("email");
  if (email === null || email.length > BOOK_LIMITS.email || CONTROL.test(email) || !EMAIL.test(email)) errors.push("email");
  const topic = raw.topic === undefined ? "" : str("topic");
  if (topic === null || topic.length > BOOK_LIMITS.topic || CONTROL_EXCEPT_NEWLINES.test(topic)) errors.push("topic");
  const start = str("start");
  if (start === null || !INSTANT.test(start) || Number.isNaN(Date.parse(start))) errors.push("start");
  const timeZone = str("timeZone");
  if (timeZone === null || timeZone.length === 0 || timeZone.length > 64 || !isTimeZone(timeZone)) errors.push("timeZone");
  const language = str("language");
  if (language === null || !LANGUAGES.has(language)) errors.push("language");

  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { name: name!, email: email!, topic: topic!, start: start!, timeZone: timeZone!, language: language as BookingFields["language"], turnstileToken: token as string },
  };
}
