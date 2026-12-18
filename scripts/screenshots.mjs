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
];
const WIDTHS = [1440, 768, 390];
const only = process.argv[2];

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
for (const width of WIDTHS) {
  // reduced motion gives a settled, comparable frame: reveals shown, shaders still
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce", deviceScaleFactor: 1 });
  for (const [name, path, hash] of ROUTES) {
    if (only && only !== name) continue;
    for (const [kind, url] of [["site", SITE + path], ["prototype", PROTO + hash]]) {
      const page = await ctx.newPage();
      await page.goto(url, { waitUntil: "load" });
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
