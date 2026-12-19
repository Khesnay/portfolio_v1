import type { Page } from "@playwright/test";

export const LANGS = ["en", "fr", "es"] as const;
export type Lang = (typeof LANGS)[number];

/** English is at the root; French and Spanish are the same paths under /fr and /es. */
export const local = (lang: Lang, path: string) => (lang === "en" ? path : path === "/" ? `/${lang}` : `/${lang}${path}`);

// Titles as in the copy reference (_handoff/copy), "Search and sharing" rows.
const PAGES = [
  { name: "home", path: "/", accent: "acid", titles: { en: "Software engineering for regulated crypto firms | KHS Digital", fr: "Ingénierie logicielle pour les acteurs crypto régulés | KHS Digital", es: "Ingeniería de software para empresas cripto reguladas | KHS Digital" } },
  { name: "travel-rule", path: "/case-studies/travel-rule", accent: "acid", titles: { en: "Travel Rule implementation | Max", fr: "Mise en œuvre de la Travel Rule | Max", es: "Implantación de la Travel Rule | Max" } },
  { name: "kyc-kyb", path: "/case-studies/kyc-kyb", accent: "blue", titles: { en: "KYC and KYB integration | Max", fr: "Intégration KYC et KYB | Max", es: "Integración KYC y KYB | Max" } },
  { name: "compliance-suite", path: "/case-studies/compliance-suite", accent: "lilac", titles: { en: "Compliance suite | Max", fr: "Suite conformité | Max", es: "Suite de cumplimiento | Max" } },
  { name: "contact", path: "/contact", accent: "peach", titles: { en: "Contact | Max", fr: "Contact | Max", es: "Contacto | Max" } },
  { name: "privacy", path: "/privacy", accent: "acid", titles: { en: "Privacy | Max", fr: "Confidentialité | Max", es: "Privacidad | Max" } },
] as const;

export const ROUTES = LANGS.flatMap((lang) =>
  PAGES.map((p) => ({ name: lang === "en" ? p.name : `${lang} ${p.name}`, page: p.name, lang, path: local(lang, p.path), plain: p.path, title: p.titles[lang], accent: p.accent })),
);

export const NOT_FOUND = { en: "Page not found | Max", fr: "Page introuvable | Max", es: "Página no encontrada | Max" } as const;

export const WIDTHS = [1440, 1024, 768, 390] as const;

/** Brings each reveal target into view in turn until all have fired, then returns to the top. */
export async function revealAll(page: Page) {
  const left = await page.evaluate(async () => {
    const pending = () => [...document.querySelectorAll<HTMLElement>(".rv, [data-split]")].filter((el) => !el.classList.contains("in"));
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    for (let tries = 0; tries < 400; tries++) {
      const el = pending()[0];
      if (!el) break;
      el.scrollIntoView({ block: "center", behavior: "instant" });
      await frame();
    }
    scrollTo({ top: 0, behavior: "instant" });
    return pending().map((el) => `${el.tagName}.${el.className}: ${el.textContent?.slice(0, 40)}`);
  });
  if (left.length) throw new Error(`never revealed: ${left.join(" | ")}`);
}

/** Replaces Turnstile with a stub that returns a token at once, so form tests need no network. */
export async function stubTurnstile(page: Page) {
  await page.route("https://challenges.cloudflare.com/**", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `window.turnstile={render:(el,o)=>{window.__ts=o;return "w"},execute:()=>setTimeout(()=>window.__ts.callback("test-token"),10),remove:()=>{}};`,
    }),
  );
}

/** Five working days from Monday 21 December 2026, as /api/slots returns them: Thursday is full, the others have times. */
export const SLOT_DAYS = [21, 22, 23, 24, 25].map((d, i) => ({
  at: new Date(Date.UTC(2026, 11, d, 11)).toISOString(),
  slots: i === 3 ? [] : [8, 9, 10, 13, 14].flatMap((h) => [0, 30].map((m) => new Date(Date.UTC(2026, 11, d, h + (i % 2), m)).toISOString())),
}));

/** Answers /api/slots without the Worker (which has no key locally and says so with a 503). */
export async function stubSlots(page: Page, days: { at: string; slots: string[] }[] = SLOT_DAYS) {
  await page.route("**/api/slots", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, days }) }));
}

/** Switches WebGL off: for checks that are not about the shaders, which are slow to draw without a GPU (as on CI). */
export async function noWebGL(page: Page) {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return /webgl/.test(type) ? null : (get as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof get;
  });
}
