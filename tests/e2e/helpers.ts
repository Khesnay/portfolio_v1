import type { Page } from "@playwright/test";

export const ROUTES = [
  { name: "home", path: "/", title: "Max | Compliance software for crypto and payment firms", accent: "acid" },
  { name: "travel-rule", path: "/case-studies/travel-rule", title: "Travel Rule implementation | Max", accent: "acid" },
  { name: "kyc-kyb", path: "/case-studies/kyc-kyb", title: "KYC and KYB integration | Max", accent: "blue" },
  { name: "compliance-suite", path: "/case-studies/compliance-suite", title: "Compliance suite | Max", accent: "lilac" },
  { name: "contact", path: "/contact", title: "Contact | Max", accent: "acid" },
] as const;

export const WIDTHS = [1440, 1024, 768, 390] as const;

/** Brings each reveal target into view in turn until all have fired, then returns to the top. */
export async function revealAll(page: Page) {
  const left = await page.evaluate(async () => {
    const pending = () => [...document.querySelectorAll<HTMLElement>(".rv, [data-split]")].filter((el) => !el.classList.contains("in"));
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    for (let tries = 0; tries < 400; tries++) {
      const el = pending()[0];
      if (!el) break;
      // instant: the page scrolls smoothly by default, which would not arrive in time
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
