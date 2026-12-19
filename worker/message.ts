// POST /api/message: verify Turnstile, validate, email Max. Nothing about the visitor is stored or logged.
// Order matters: origin, shape and size, then Turnstile before any field is looked at.
import { validateRequest } from "../lib/validation";
import { readJson, reply, sameOrigin, tokenOf, turnstilePasses, type Fetch } from "./http";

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
  TURNSTILE_SECRET_KEY: string;
  MAIL_FROM: string;
  MAIL_TO: string;
};

/** Email Service errors that mean sending is not set up yet, not that this message is bad. */
const SETUP_ERRORS = new Set(["E_SENDER_NOT_VERIFIED", "E_RECIPIENT_NOT_ALLOWED", "E_RECIPIENT_PLAN_RESTRICTED", "E_SENDER_DOMAIN_NOT_AVAILABLE"]);

const errorCode = (err: unknown): string | undefined => {
  if (typeof err !== "object" || err === null) return undefined;
  const code = (err as { code?: unknown }).code;
  if (typeof code === "string") return code;
  const message = (err as { message?: unknown }).message;
  return typeof message === "string" ? /\bE_[A-Z_]+\b/.exec(message)?.[0] : undefined;
};

export async function handleMessage(request: Request, env: MessageEnv, fetchImpl: Fetch = fetch): Promise<Response> {
  if (request.method !== "POST") return reply(405, { ok: false, error: "method_not_allowed" }, { allow: "POST" });

  if (!sameOrigin(request)) return reply(403, { ok: false, error: "forbidden" });

  // Fail closed with a clear 503 until Turnstile and email are set up. Never fake success.
  if (!env.TURNSTILE_SECRET_KEY || !env.MAILER || !env.MAIL_FROM || !env.MAIL_TO) {
    console.error("message handler is missing configuration", {
      turnstileSecret: Boolean(env.TURNSTILE_SECRET_KEY),
      mailer: Boolean(env.MAILER),
      from: Boolean(env.MAIL_FROM),
      to: Boolean(env.MAIL_TO),
    });
    return reply(503, { ok: false, error: "not_configured" });
  }

  const body = await readJson(request);
  if (!body.ok) return reply(body.status, { ok: false, error: "bad_request" });

  const token = tokenOf(body.value);
  if (!token) return reply(403, { ok: false, error: "turnstile_failed" });

  let human: boolean;
  try {
    human = await turnstilePasses(token, env.TURNSTILE_SECRET_KEY, request.headers.get("cf-connecting-ip"), fetchImpl);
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
      text: [`From: ${name} <${m.email}>`, `Company: ${m.company || "(none)"}`, "", m.message].join("\n"),
    });
  } catch (err) {
    const code = errorCode(err);
    if (code && SETUP_ERRORS.has(code)) {
      console.error("email sending is not set up", code);
      return reply(503, { ok: false, error: "email_not_configured" });
    }
    // the code only: an error from the mail service can quote the message it was given
    console.error("sending the message failed", code ?? "unknown error");
    return reply(502, { ok: false, error: "send_failed" });
  }
  return reply(200, { ok: true });
}
