// What the /api routes share: JSON replies, a size-limited body reader, the same-origin check and Turnstile.
export type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const MAX_BODY_BYTES = 32 * 1024;

export const reply = (status: number, body: Record<string, unknown>, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });

/** Same-origin only: the forms are served by this Worker, so a browser always sends a matching Origin. */
export const sameOrigin = (request: Request) => {
  const origin = request.headers.get("origin");
  return Boolean(origin) && origin === new URL(request.url).origin;
};

export async function readJson(request: Request): Promise<{ ok: true; value: unknown } | { ok: false; status: number }> {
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

/** The Turnstile token of a request body, if it has one. Read before any other field is looked at. */
export const tokenOf = (body: unknown): string | null => {
  const token = typeof body === "object" && body !== null ? (body as Record<string, unknown>).turnstileToken : undefined;
  return typeof token === "string" && token.length > 0 ? token : null;
};

/** Asks Turnstile whether the token is good. Throws when Turnstile cannot be reached, so the caller fails closed. */
export async function turnstilePasses(token: string, secret: string, ip: string | null, fetchImpl: Fetch): Promise<boolean> {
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
