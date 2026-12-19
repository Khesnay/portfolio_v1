import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { handleMessage, type MessageEnv } from "@/worker/message";

const ORIGIN = "https://khsdigital.com";
const body = {
  firstName: "Ada",
  lastName: "Lovelace",
  email: "ada@example.com",
  company: "Analytical Engines",
  message: "A small internal tool, by March.",
  turnstileToken: "token-123",
};

const req = (init: { method?: string; origin?: string | null; type?: string; body?: string } = {}) => {
  const headers = new Headers({ "content-type": init.type ?? "application/json", "cf-connecting-ip": "203.0.113.9" });
  if (init.origin !== null) headers.set("origin", init.origin ?? ORIGIN);
  return new Request(`${ORIGIN}/api/message`, {
    method: init.method ?? "POST",
    headers,
    body: (init.method ?? "POST") === "POST" ? (init.body ?? JSON.stringify(body)) : undefined,
  });
};

const siteverify = (result: unknown, ok = true) =>
  vi.fn(async () => new Response(JSON.stringify(result), { status: ok ? 200 : 500, headers: { "content-type": "application/json" } }));

let send: ReturnType<typeof vi.fn>;
let env: MessageEnv;
let error: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  send = vi.fn(async () => ({ messageId: "m1" }));
  env = { MAILER: { send } as unknown as MessageEnv["MAILER"], TURNSTILE_SECRET_KEY: "secret", MAIL_FROM: "contact@khsdigital.com", MAIL_TO: "max@example.com" };
  error = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

const json = async (r: Response) => (await r.json()) as Record<string, unknown>;

describe("POST /api/message", () => {
  it("only allows POST", async () => {
    const r = await handleMessage(req({ method: "GET" }), env, siteverify({ success: true }));
    expect(r.status).toBe(405);
    expect(r.headers.get("allow")).toBe("POST");
  });

  it("rejects a cross-origin or origin-less request before calling Turnstile", async () => {
    const verify = siteverify({ success: true });
    expect((await handleMessage(req({ origin: "https://evil.example" }), env, verify)).status).toBe(403);
    expect((await handleMessage(req({ origin: null }), env, verify)).status).toBe(403);
    expect(verify).not.toHaveBeenCalled();
  });

  it("rejects a body that is not JSON", async () => {
    expect((await handleMessage(req({ type: "text/plain" }), env, siteverify({ success: true }))).status).toBe(415);
    expect((await handleMessage(req({ body: "{not json" }), env, siteverify({ success: true }))).status).toBe(400);
  });

  it("rejects an oversized body", async () => {
    const r = await handleMessage(req({ body: JSON.stringify({ ...body, message: "a".repeat(40_000) }) }), env, siteverify({ success: true }));
    expect(r.status).toBe(413);
  });

  it("returns 503 when the Turnstile secret is missing", async () => {
    const verify = siteverify({ success: true });
    const r = await handleMessage(req(), { ...env, TURNSTILE_SECRET_KEY: "" }, verify);
    expect(r.status).toBe(503);
    expect(await json(r)).toEqual({ ok: false, error: "not_configured" });
    expect(verify).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalled();
  });

  it("verifies Turnstile with the secret, token and visitor IP", async () => {
    const verify = siteverify({ success: true });
    await handleMessage(req(), env, verify);
    expect(verify).toHaveBeenCalledOnce();
    const [url, init] = verify.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    expect(JSON.parse(String(init.body))).toEqual({ secret: "secret", response: "token-123", remoteip: "203.0.113.9" });
  });

  it("rejects a missing token or a failed Turnstile check, and sends nothing", async () => {
    const { turnstileToken: _t, ...noToken } = body;
    expect((await handleMessage(req({ body: JSON.stringify(noToken) }), env, siteverify({ success: true }))).status).toBe(403);
    expect((await handleMessage(req(), env, siteverify({ success: false, "error-codes": ["invalid-input-response"] }))).status).toBe(403);
    expect((await handleMessage(req(), env, siteverify({ success: "true" }))).status).toBe(403);
    expect(send).not.toHaveBeenCalled();
  });

  it("checks Turnstile before validating fields", async () => {
    const r = await handleMessage(req({ body: JSON.stringify({ ...body, email: "bad" }) }), env, siteverify({ success: false }));
    expect(r.status).toBe(403);
  });

  it("returns 503 and logs when Turnstile cannot be reached", async () => {
    const verify = vi.fn(async () => {
      throw new Error("network down");
    });
    const r = await handleMessage(req(), env, verify);
    expect(r.status).toBe(503);
    expect(send).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalled();
  });

  it("rejects invalid fields with the field names", async () => {
    const r = await handleMessage(req({ body: JSON.stringify({ ...body, firstName: "", email: "x" }) }), env, siteverify({ success: true }));
    expect(r.status).toBe(422);
    expect((await json(r)).fields).toEqual(expect.arrayContaining(["firstName", "email"]));
    expect(send).not.toHaveBeenCalled();
  });

  it("sends the message to Max, with the visitor as reply-to", async () => {
    const r = await handleMessage(req(), env, siteverify({ success: true }));
    expect(r.status).toBe(200);
    expect(await json(r)).toEqual({ ok: true });
    expect(send).toHaveBeenCalledOnce();
    const mail = send.mock.calls[0]![0];
    expect(mail).toMatchObject({ from: { email: "contact@khsdigital.com" }, to: "max@example.com", replyTo: { email: "ada@example.com", name: "Ada Lovelace" } });
    expect(mail.subject).toContain("Ada Lovelace");
    expect(mail.text).toContain("A small internal tool, by March.");
    expect(mail.text).toContain("Analytical Engines");
    expect(mail.text).not.toMatch(/consent/i);
  });

  it("logs nothing about the visitor, whatever happens", async () => {
    send.mockRejectedValueOnce(new Error("could not deliver to ada@example.com: A small internal tool, by March."));
    await handleMessage(req(), env, siteverify({ success: true }));
    await handleMessage(req({ body: JSON.stringify({ ...body, email: "x" }) }), env, siteverify({ success: true }));
    const logged = JSON.stringify(error.mock.calls);
    for (const secret of ["Ada", "Lovelace", "ada@example.com", "Analytical", "internal tool", "203.0.113.9"]) expect(logged).not.toContain(secret);
  });

  it("returns 503 when the email binding is missing", async () => {
    const r = await handleMessage(req(), { ...env, MAILER: undefined as unknown as MessageEnv["MAILER"] }, siteverify({ success: true }));
    expect(r.status).toBe(503);
    expect(send).not.toHaveBeenCalled();
  });

  it.each(["E_SENDER_NOT_VERIFIED", "E_RECIPIENT_NOT_ALLOWED", "E_RECIPIENT_PLAN_RESTRICTED", "E_SENDER_DOMAIN_NOT_AVAILABLE"])(
    "returns 503 when email is not set up (%s)",
    async (code) => {
      send.mockRejectedValueOnce(Object.assign(new Error(code), { code }));
      const r = await handleMessage(req(), env, siteverify({ success: true }));
      expect(r.status).toBe(503);
      expect(await json(r)).toEqual({ ok: false, error: "email_not_configured" });
      expect(error).toHaveBeenCalled();
    },
  );

  it("never swallows a send failure", async () => {
    send.mockRejectedValueOnce(new Error("connection reset"));
    const r = await handleMessage(req(), env, siteverify({ success: true }));
    expect(r.status).toBe(502);
    expect(await json(r)).toEqual({ ok: false, error: "send_failed" });
    expect(error).toHaveBeenCalled();
  });
});
