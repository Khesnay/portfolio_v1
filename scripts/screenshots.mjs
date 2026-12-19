// Takes matching screenshots of the site and the prototype, side by side in docs/screenshots.
// Run with the site served on SITE (default http://localhost:8788): node scripts/screenshots.mjs
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const SITE = process.env.SITE ?? "http://localhost:8788";
const PROTO = "file://" + fileURLToPath(new URL("../_handoff/prototype/index.html", import.meta.url));
const OUT = fileURLToPath(new URL("../docs/screenshots/", import.meta.url));
const ROUTES = [
  ["home", "/", "#home"],
  ["travel-rule", "/case-studies/travel-rule", "#travel-rule"],
  ["kyc-kyb", "/case-studies/kyc-kyb", "#kyc-kyb"],
  ["compliance-suite", "/case-studies/compliance-suite", "#compliance-suite"],
  ["contact", "/contact", "#contact"],
  ["privacy", "/privacy", "#privacy"],
  ["not-found", "/no-such-page", "#not-found"],
  ["fr-home", "/fr", "#home", "fr"],
  ["fr-contact", "/fr/contact", "#contact", "fr"],
  ["es-kyc-kyb", "/es/case-studies/kyc-kyb", "#kyc-kyb", "es"],
];
// The prototype makes up its free times from the clock. Both pages get this clock (a Monday morning in Barcelona),
// and the site is given the prototype's times in place of /api/slots, so the two calendars show the same thing.
const NOW = new Date("2026-12-21T07:00:00Z");
const WIDTHS = [1440, 768, 390];
const only = process.argv[2];

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
for (const width of WIDTHS) {
  // reduced motion gives a settled, comparable frame: reveals shown, shaders still
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce", deviceScaleFactor: 1, timezoneId: "Europe/Madrid" });
  for (const [name, path, hash, lang = "en"] of ROUTES) {
    if (only && only !== name) continue;
    let days = [];
    // the prototype first: it says which times are free
    for (const [kind, url] of [["prototype", PROTO + hash], ["site", SITE + path]]) {
      const page = await ctx.newPage();
      await page.clock.setFixedTime(NOW);
      if (kind === "prototype") await page.addInitScript((l) => sessionStorage.setItem("lang", l), lang);
      else await page.route("**/api/slots", (route) => route.fulfill({ json: { ok: true, days } }));
      await page.goto(url, { waitUntil: "load" });
      if (kind === "prototype") days = await page.evaluate(() => bookDays().map((d) => ({ at: d.at.toISOString(), slots: d.slots.map((t) => t.toISOString()) })));
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${OUT}${name}-${width}-${kind}.jpg`, fullPage: true, type: "jpeg", quality: 70 });
      await page.close();
    }
  }
  await ctx.close();
}
await browser.close();
console.log("done");
