// POST /api/message: verify Turnstile, validate, email Max. Nothing is stored.
// Order matters: origin, shape and size, then Turnstile before any field is looked at.
import { validateRequest } from "../lib/validation";

/** The part of the send_email binding this handler uses (structurally a SendEmail). */
export type Mailer = {
  send(message: {
    from: { name: string; email: string };
    to: string;
    replyTo: { name: string; email: string };
    subject: string;
    text: string;
  }): Promise<unknown>;
};

export type MessageEnv = {
  MAILER: Mailer;
  TURNSTILE_SECRET: string;
  MAIL_FROM: string;
  MAIL_TO: string;
};

type Fetch = (input: string, init: RequestInit) => Promise<Response>;

const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const MAX_BODY_BYTES = 16 * 1024;

const reply = (status: number, body: Record<string, unknown>, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });

async function readJson(request: Request): Promise<{ ok: true; value: unknown } | { ok: false; status: number }> {
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) return { ok: false, status: 415 };
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) return { ok: false, status: 413 };
  const buf = await request.arrayBuffer();
  if (buf.byteLength > MAX_BODY_BYTES) return { ok: false, status: 413 };
  try {
    return { ok: true, value: JSON.parse(new TextDecoder().decode(buf)) as unknown };
  } catch {
    return { ok: false, status: 400 };
  }
}

async function turnstilePasses(token: string, secret: string, ip: string | null, fetchImpl: Fetch): Promise<boolean> {
  const res = await fetchImpl(SITEVERIFY, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ secret, response: token, ...(ip ? { remoteip: ip } : {}) }),
  });
  if (!res.ok) throw new Error(`siteverify returned ${res.status}`);
  const data = (await res.json()) as { success?: unknown; "error-codes"?: unknown };
  if (data.success !== true) console.error("turnstile rejected", data["error-codes"]);
  return data.success === true;
}

export async function handleMessage(request: Request, env: MessageEnv, fetchImpl: Fetch = fetch): Promise<Response> {
  if (request.method !== "POST") return reply(405, { ok: false, error: "method_not_allowed" }, { allow: "POST" });

  // Same-origin only: the form is served by this Worker, so a browser always sends a matching Origin.
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return reply(403, { ok: false, error: "forbidden" });

  if (!env.TURNSTILE_SECRET || !env.MAIL_FROM || !env.MAIL_TO) {
    console.error("message handler is missing configuration");
    return reply(500, { ok: false, error: "not_configured" });
  }

  const body = await readJson(request);
  if (!body.ok) return reply(body.status, { ok: false, error: "bad_request" });

  const token = typeof body.value === "object" && body.value !== null ? (body.value as Record<string, unknown>).turnstileToken : undefined;
  if (typeof token !== "string" || token.length === 0) return reply(403, { ok: false, error: "turnstile_failed" });

  let human: boolean;
  try {
    human = await turnstilePasses(token, env.TURNSTILE_SECRET, request.headers.get("cf-connecting-ip"), fetchImpl);
  } catch (err) {
    console.error("turnstile verification unavailable", err);
    return reply(503, { ok: false, error: "turnstile_unavailable" });
  }
  if (!human) return reply(403, { ok: false, error: "turnstile_failed" });

  const parsed = validateRequest(body.value);
  if (!parsed.ok) return reply(422, { ok: false, error: "invalid", fields: parsed.errors });

  const m = parsed.value;
  const name = `${m.firstName} ${m.lastName}`;
  try {
    await env.MAILER.send({
      from: { name: "khsdigital.com", email: env.MAIL_FROM },
      to: env.MAIL_TO,
      replyTo: { name, email: m.email },
      subject: `New message from ${name}`,
      text: [`From: ${name} <${m.email}>`, `Company: ${m.company || "(none)"}`, "", m.message, "", "Consent given to use these details to answer this request."].join("\n"),
    });
  } catch (err) {
    console.error("sending the message failed", err);
    return reply(502, { ok: false, error: "send_failed" });
  }
  return reply(200, { ok: true });
}
