import { describe, expect, it } from "vitest";
import { LIMITS, validateFields, validateRequest } from "@/lib/validation";

const good = {
  firstName: "Ada",
  lastName: "Lovelace",
  email: "ada@example.com",
  company: "",
  message: "A small internal tool, by March.",
  consent: true,
};

describe("LIMITS", () => {
  it("sets a sensible, positive limit for every field", () => {
    for (const [field, n] of Object.entries(LIMITS)) {
      expect(Number.isInteger(n), field).toBe(true);
      expect(n, field).toBeGreaterThan(0);
    }
    expect(LIMITS.email).toBeLessThanOrEqual(254);
    expect(LIMITS.message).toBeGreaterThanOrEqual(500);
    expect(LIMITS.firstName).toBeGreaterThanOrEqual(40);
  });
});

describe("validateFields", () => {
  it("accepts a complete message and trims it", () => {
    const r = validateFields({ ...good, firstName: "  Ada ", company: " Analytical Engines " });
    expect(r).toEqual({ ok: true, value: { ...good, company: "Analytical Engines" } });
  });

  it("treats company as optional", () => {
    const { company: _omit, ...rest } = good;
    expect(validateFields(rest).ok).toBe(true);
  });

  it("rejects anything that is not an object", () => {
    for (const raw of [null, undefined, "x", 1, [], true]) expect(validateFields(raw).ok).toBe(false);
  });

  it("rejects a missing or non-boolean consent", () => {
    expect(validateFields({ ...good, consent: false })).toMatchObject({ ok: false, errors: ["consent"] });
    expect(validateFields({ ...good, consent: "true" })).toMatchObject({ ok: false, errors: ["consent"] });
    const { consent: _c, ...noConsent } = good;
    expect(validateFields(noConsent)).toMatchObject({ ok: false, errors: ["consent"] });
  });

  it.each(["not-an-email", "a@b", "a b@example.com", "@example.com", "ada@", ""])("rejects the email %j", (email) => {
    expect(validateFields({ ...good, email })).toMatchObject({ ok: false, errors: ["email"] });
  });

  it("rejects blank required fields", () => {
    const r = validateFields({ ...good, firstName: "  ", lastName: "", message: "\n" });
    expect(r).toMatchObject({ ok: false });
    if (!r.ok) expect(r.errors.sort()).toEqual(["firstName", "lastName", "message"]);
  });

  it.each(Object.keys(LIMITS) as (keyof typeof LIMITS)[])("rejects %s one character over its limit", (field) => {
    const n = LIMITS[field];
    const value = field === "email" ? `${"a".repeat(n - 11)}@example.com` : "a".repeat(n + 1);
    expect(validateFields({ ...good, [field]: value })).toMatchObject({ ok: false, errors: [field] });
  });

  it("rejects line breaks in single-line fields, so they cannot reach email headers", () => {
    expect(validateFields({ ...good, lastName: "Lovelace\r\nBcc: x@example.com" })).toMatchObject({ ok: false, errors: ["lastName"] });
    expect(validateFields({ ...good, message: "Line one\nLine two" }).ok).toBe(true);
  });

  it("rejects non-string field values", () => {
    expect(validateFields({ ...good, firstName: 42 })).toMatchObject({ ok: false, errors: ["firstName"] });
  });
});

describe("validateRequest", () => {
  it("requires a Turnstile token and rejects unknown fields", () => {
    expect(validateRequest({ ...good, turnstileToken: "tok" }).ok).toBe(true);
    expect(validateRequest(good)).toMatchObject({ ok: false, errors: ["turnstileToken"] });
    expect(validateRequest({ ...good, turnstileToken: "tok", admin: true })).toMatchObject({ ok: false, errors: ["admin"] });
  });
});
