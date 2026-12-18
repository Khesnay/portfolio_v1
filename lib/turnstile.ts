// Invisible Turnstile: the script loads on the first submit, and a token is fetched per submit.
type Widget = string;
type TurnstileApi = {
  render(el: HTMLElement, opts: Record<string, unknown>): Widget;
  execute(id: Widget): void;
  remove(id: Widget): void;
};
declare global { interface Window { turnstile?: TurnstileApi } }

const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<TurnstileApi> | null = null;

function load(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SRC;
    s.async = true;
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile did not load")));
    s.onerror = () => { loading = null; reject(new Error("turnstile script failed to load")); };
    document.head.appendChild(s);
  });
  return loading;
}

export async function getTurnstileToken(container: HTMLElement, sitekey: string): Promise<string> {
  if (!sitekey) throw new Error("turnstile site key is not configured");
  const ts = await load();
  return new Promise<string>((resolve, reject) => {
    let id: Widget | null = null;
    const done = (fn: () => void) => { fn(); if (id !== null) ts.remove(id); };
    id = ts.render(container, {
      sitekey,
      execution: "execute",
      appearance: "interaction-only",
      callback: (token: string) => done(() => resolve(token)),
      "error-callback": (code: string) => { done(() => reject(new Error(`turnstile error ${code}`))); return true; },
      "expired-callback": () => done(() => reject(new Error("turnstile token expired"))),
      "timeout-callback": () => done(() => reject(new Error("turnstile timed out"))),
    });
    ts.execute(id);
  });
}
