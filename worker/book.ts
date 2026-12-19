// GET /api/slots and POST /api/book: call booking in the site's own UI, with Cal.com behind it.
// Nothing about the visitor is stored or logged here: logs carry status codes and field names only.
import { validateBooking } from "../lib/booking";
import { CalError, createBooking, forgetSlots, freeSlots, type CalEnv } from "./cal";
import { readJson, reply, sameOrigin, tokenOf, turnstilePasses, type Fetch } from "./http";

export type BookEnv = CalEnv & { TURNSTILE_SECRET_KEY?: string };

const configured = <E extends CalEnv>(env: E): env is E & Required<CalEnv> => Boolean(env.CAL_API_KEY) && /^\d+$/.test(env.CAL_EVENT_TYPE_ID ?? "");

const missing = (env: BookEnv) => {
  console.error("booking is missing configuration", { calKey: Boolean(env.CAL_API_KEY), eventType: Boolean(env.CAL_EVENT_TYPE_ID), turnstileSecret: Boolean(env.TURNSTILE_SECRET_KEY) });
  return reply(503, { ok: false, error: "not_configured" });
};

const upstream = (what: string, err: unknown) => {
  console.error(`${what} failed`, err instanceof CalError ? err.status : "request error");
  return reply(502, { ok: false, error: "upstream_failed" });
};

export async function handleSlots(request: Request, env: BookEnv, fetchImpl: Fetch = fetch, now: () => number = Date.now): Promise<Response> {
  if (request.method !== "GET") return reply(405, { ok: false, error: "method_not_allowed" }, { allow: "GET" });
  // Fail closed with a clear 503 until the key is set. The page then points to the message form.
  if (!configured(env)) return missing(env);
  try {
    return reply(200, { ok: true, days: await freeSlots(env, fetchImpl, now()) });
  } catch (err) {
    return upstream("reading slots", err);
  }
}

export async function handleBook(request: Request, env: BookEnv, fetchImpl: Fetch = fetch, now: () => number = Date.now): Promise<Response> {
  if (request.method !== "POST") return reply(405, { ok: false, error: "method_not_allowed" }, { allow: "POST" });
  if (!sameOrigin(request)) return reply(403, { ok: false, error: "forbidden" });
  if (!configured(env) || !env.TURNSTILE_SECRET_KEY) return missing(env);

  const body = await readJson(request);
  if (!body.ok) return reply(body.status, { ok: false, error: "bad_request" });

  // Turnstile first, before any field is looked at.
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

  const parsed = validateBooking(body.value);
  if (!parsed.ok) return reply(422, { ok: false, error: "invalid", fields: parsed.errors });
  const { turnstileToken: _token, ...booking } = parsed.value;

  // The start must be one of the slots on offer right now: never a time the visitor made up.
  const offered = async () => (await freeSlots(env, fetchImpl, now())).some((d) => d.slots.includes(booking.start));
  try {
    if (!(await offered())) return reply(409, { ok: false, error: "slot_unavailable" });
  } catch (err) {
    return upstream("reading slots", err);
  }

  try {
    await createBooking(env, booking, fetchImpl);
  } catch (err) {
    // Someone else may have taken the slot in the meantime: ask again, and say so if it is gone.
    forgetSlots();
    try {
      if (!(await offered())) return reply(409, { ok: false, error: "slot_unavailable" });
    } catch { /* reported below as the booking failure it is */ }
    return upstream("creating the booking", err);
  }
  forgetSlots();
  return reply(201, { ok: true });
}
