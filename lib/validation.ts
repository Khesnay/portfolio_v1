// Contact form validation, shared by the browser form and the Worker.
// The Worker's check is the one that counts: the browser check only saves a round trip.

export type MessageFields = {
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  message: string;
  consent: true;
};

export type FieldName = keyof MessageFields;

export type Result<T> = { ok: true; value: T } | { ok: false; errors: string[] };

// Maximum length, in characters, of each field after trimming.
// TODO(human): set the limit for each field.
export const LIMITS = {
  firstName: 0,
  lastName: 0,
  email: 0,
  company: 0,
  message: 0,
} as const satisfies Record<Exclude<FieldName, "consent">, number>;

/** Turnstile tokens are at most 2,048 characters. */
const TOKEN_MAX = 2048;

const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
// Carriage returns, line feeds and other control characters never belong in a one-line field.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]/;
// The message may hold line breaks and tabs, but no other control characters.
// eslint-disable-next-line no-control-regex
const CONTROL_EXCEPT_NEWLINES = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function text(raw: Record<string, unknown>, field: Exclude<FieldName, "consent">, required: boolean, multiline = false): string | null {
  const v = raw[field] ?? "";
  if (typeof v !== "string") return null;
  const s = v.trim();
  if (required && s.length === 0) return null;
  if (s.length > LIMITS[field]) return null;
  if ((multiline ? CONTROL_EXCEPT_NEWLINES : CONTROL).test(s)) return null;
  return s;
}

/** Checks the visitor's fields. Fails closed: anything unexpected is an error. */
export function validateFields(raw: unknown): Result<MessageFields> {
  if (!isRecord(raw)) return { ok: false, errors: ["body"] };
  const errors: FieldName[] = [];

  const firstName = text(raw, "firstName", true);
  const lastName = text(raw, "lastName", true);
  const company = text(raw, "company", false);
  const message = text(raw, "message", true, true);
  let email = text(raw, "email", true);
  if (email !== null && !EMAIL.test(email)) email = null;

  if (firstName === null) errors.push("firstName");
  if (lastName === null) errors.push("lastName");
  if (email === null) errors.push("email");
  if (company === null) errors.push("company");
  if (message === null) errors.push("message");
  if (raw.consent !== true) errors.push("consent");

  if (errors.length > 0 || firstName === null || lastName === null || email === null || company === null || message === null) {
    return { ok: false, errors };
  }
  return { ok: true, value: { firstName, lastName, email, company, message, consent: true } };
}

const ALLOWED = new Set<string>(["firstName", "lastName", "email", "company", "message", "consent", "turnstileToken"]);

/** Checks the whole request body the Worker receives: the fields plus the Turnstile token, and nothing else. */
export function validateRequest(raw: unknown): Result<MessageFields & { turnstileToken: string }> {
  if (!isRecord(raw)) return { ok: false, errors: ["body"] };
  const unknown = Object.keys(raw).filter((k) => !ALLOWED.has(k));
  if (unknown.length > 0) return { ok: false, errors: unknown };
  const token = raw.turnstileToken;
  if (typeof token !== "string" || token.length === 0 || token.length > TOKEN_MAX) return { ok: false, errors: ["turnstileToken"] };
  const fields = validateFields(raw);
  return fields.ok ? { ok: true, value: { ...fields.value, turnstileToken: token } } : fields;
}
