// Parity test: the built site must match the approved prototype.
// It opens the prototype (_handoff/prototype/index.html) and the built site side by side,
// at the same viewport, and compares computed styles, positions, behaviour and pixels.
// Copied from _handoff/parity/parity.spec.ts. Run with: pnpm test:e2e parity
import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const SITE = process.env.SITE_URL ?? "http://localhost:8788";
const PROTO = pathToFileURL(path.resolve(import.meta.dirname, "../../_handoff/prototype/index.html")).href;

const ROUTES: { hash: string; path: string; acc: string }[] = [
  { hash: "home", path: "/", acc: "acid" },
  { hash: "travel-rule", path: "/case-studies/travel-rule", acc: "acid" },
  { hash: "kyc-kyb", path: "/case-studies/kyc-kyb", acc: "blue" },
  { hash: "compliance-suite", path: "/case-studies/compliance-suite", acc: "lilac" },
  { hash: "contact", path: "/contact", acc: "peach" },
];
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
];
const PROPS = ["fontSize", "fontWeight", "lineHeight", "letterSpacing", "color", "backgroundColor", "borderTopColor", "borderTopWidth", "borderRadius", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "textTransform", "textAlign", "opacity"] as const;
const SELECTOR = "h1,h2,h3,p,a,button,label,input,textarea,li,.glass,.contact,.faq,.hero-card,.hero-panel,.rail,.article,.toc,.card,.foot,.hdr,.art";

// Freeze everything that moves, so both pages are compared in their settled state.
async function settle(page: Page) {
  await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}canvas{visibility:hidden!important}" });
  await page.evaluate(() => {
    document.querySelectorAll(".rv").forEach((e) => e.classList.add("in"));
    window.scrollTo(0, 0);
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
}

async function dump(page: Page) {
  return page.evaluate(({ sel, props }) => {
    const out: Record<string, string | number>[] = [];
    const seen = new Map<string, number>();
    document.querySelectorAll(sel).forEach((e) => {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height) return;
      if (e.closest(".cal-preview")) return; // review-only block, not in the prototype
      const cs = getComputedStyle(e) as unknown as Record<string, string>;
      const text = ((e as HTMLInputElement).placeholder || e.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40);
      const base = `${e.tagName.toLowerCase()}|${text}`;
      const n = (seen.get(base) ?? 0) + 1;
      seen.set(base, n);
      const o: Record<string, string | number> = { key: `${base}#${n}`, x: Math.round(r.left), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height) };
      for (const p of props) o[p] = cs[p] ?? "";
      out.push(o);
    });
    return out;
  }, { sel: SELECTOR, props: PROPS as unknown as string[] });
}

for (const vp of VIEWPORTS) {
  for (const r of ROUTES) {
    test(`styles and layout match: ${r.path} @${vp.width}`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: vp, reducedMotion: "no-preference" });
      const proto = await ctx.newPage();
      const site = await ctx.newPage();
      await proto.goto(`${PROTO}#${r.hash}`);
      await site.goto(`${SITE}${r.path}`);
      await Promise.all([settle(proto), settle(site)]);
      const [a, b] = await Promise.all([dump(proto), dump(site)]);
      const bMap = new Map(b.map((o) => [o.key, o]));
      const diffs: string[] = [];
      for (const o of a) {
        const s = bMap.get(o.key as string);
        if (!s) { diffs.push(`missing on site: ${o.key}`); continue; }
        for (const k of ["x", "y", "w", "h"] as const) {
          if (Math.abs((o[k] as number) - (s[k] as number)) > 2) diffs.push(`${o.key} ${k}: ${o[k]} vs ${s[k]}`);
        }
        for (const p of PROPS) if (o[p] !== s[p]) diffs.push(`${o.key} ${p}: ${o[p]} vs ${s[p]}`);
      }
      const aKeys = new Set(a.map((o) => o.key));
      for (const o of b) if (!aKeys.has(o.key)) diffs.push(`extra on site: ${o.key}`);
      expect(diffs, diffs.slice(0, 60).join("\n")).toEqual([]);
      await ctx.close();
    });

    test(`pixels match: ${r.path} @${vp.width}`, async ({ browser }, testInfo) => {
      const ctx = await browser.newContext({ viewport: vp });
      const proto = await ctx.newPage();
      const site = await ctx.newPage();
      await proto.goto(`${PROTO}#${r.hash}`);
      await site.goto(`${SITE}${r.path}`);
      await Promise.all([settle(proto), settle(site)]);
      // The prototype screenshot is written as the baseline, then the site is compared against it.
      const name = `${r.hash}-${vp.width}.png`;
      const baseline = testInfo.snapshotPath(name);
      fs.mkdirSync(path.dirname(baseline), { recursive: true });
      fs.writeFileSync(baseline, await proto.screenshot({ fullPage: true }));
      // The Cal.com iframe is third-party and loads only in the "Book a call" view; mask it if it is ever on screen.
      await site.addStyleTag({ content: ".cal-preview{display:none!important}" });
      expect(await site.screenshot({ fullPage: true, mask: [site.locator("iframe")] })).toMatchSnapshot(name, { maxDiffPixelRatio: 0.01 });
      await ctx.close();
    });
  }
}

test.describe("behaviour matches the prototype", () => {
  test("client navigation: starts at the top, closes menus, sets accent and background", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${SITE}/`);
    for (const r of ROUTES) {
      await page.evaluate(() => window.scrollTo(0, 2500));
      await page.locator(`a[href="${r.path}"]`).first().evaluate((a: HTMLAnchorElement) => a.click());
      await page.waitForURL(`**${r.path}`);
      await page.waitForTimeout(600);
      expect(await page.evaluate(() => scrollY)).toBe(0);
      expect(await page.evaluate(() => document.documentElement.dataset.acc)).toBe(r.acc);
      expect(await page.locator(".dd-menu").evaluate((e) => getComputedStyle(e).visibility)).toBe("hidden");
      // Corrected: the prototype's closed sheet is never visibility:hidden (.sheet{display:flex} beats [hidden]); it is closed when it has no "open" class and sits above the viewport.
      const sheet = page.locator("#sheet, .sheet").first();
      await expect(sheet).not.toHaveClass(/open/);
      expect(await sheet.evaluate((e) => e.getBoundingClientRect().bottom)).toBeLessThanOrEqual(0);
    }
  });

  test("header gets its blurred backdrop after 8 px of scroll and loses it at the top", async ({ page }) => {
    await page.goto(`${SITE}/case-studies/travel-rule`);
    await page.evaluate(() => window.scrollTo(0, 400));
    await expect(page.locator(".hdr")).toHaveClass(/scrolled/);
    // Corrected: the backdrop fades in over .35 s (in the prototype too, where it reads 0 at this instant), so wait for the fade to end.
    await expect.poll(() => page.locator(".hdr").evaluate((e) => getComputedStyle(e, "::before").opacity)).toBe("1");
    const before = await page.locator(".hdr").evaluate((e) => { const c = getComputedStyle(e, "::before"); return [c.opacity, c.backdropFilter || (c as unknown as Record<string, string>).webkitBackdropFilter]; });
    expect(before[0]).toBe("1");
    expect(before[1]).toContain("blur(14px)");
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.locator(".hdr")).not.toHaveClass(/scrolled/);
  });

  test("case studies dropdown stays open while the pointer crosses to it, then closes after the grace period", async ({ page }) => {
    // Corrected: this check measures a 100 ms wait inside the 350 ms grace period. Without a GPU (as on CI) the two shaders
    // hold up the browser for longer than that, so the menu closes mid-test. The shaders are not under test here, so WebGL is off.
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        return /webgl/.test(type) ? null : (get as (...a: unknown[]) => unknown).call(this, type, ...rest);
      } as typeof get;
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${SITE}/`);
    const link = page.locator(".dd");
    await link.hover();
    await expect(page.locator(".dd")).toHaveClass(/open/);
    const box = (await page.locator(".dd-menu").boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y - 10);
    await page.waitForTimeout(150);
    await expect(page.locator(".dd")).toHaveClass(/open/);
    await page.mouse.move(box.x + 40, box.y + 40);
    await expect(page.locator(".dd")).toHaveClass(/open/);
    await page.mouse.move(10, 500);
    await page.waitForTimeout(100);
    await expect(page.locator(".dd")).toHaveClass(/open/);
    await page.waitForTimeout(400);
    await expect(page.locator(".dd")).not.toHaveClass(/open/);
  });

  test("background canvas is never recreated between routes", async ({ page }) => {
    await page.goto(`${SITE}/`);
    await page.evaluate(() => ((window as unknown as { __bg: Element | null }).__bg = document.querySelector("#bg")));
    await page.locator('a[href="/contact"]').first().click();
    await page.waitForURL("**/contact");
    expect(await page.evaluate(() => (window as unknown as { __bg: Element | null }).__bg === document.querySelector("#bg"))).toBe(true);
  });

  test("no layout shift or blank frame while a page loads", async ({ page }) => {
    await page.goto(`${SITE}/`);
    const cls = await page.evaluate(() => new Promise<number>((res) => {
      let v = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) v += e.value; }).observe({ type: "layout-shift", buffered: true });
      setTimeout(() => res(v), 2500);
    }));
    expect(cls).toBeLessThan(0.02);
  });
});
