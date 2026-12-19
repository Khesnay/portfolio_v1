// Parity test: the built site must match the approved prototype.
// It opens the prototype (_handoff/prototype/index.html) and the built site side by side,
// at the same viewport and in the same language, and compares computed styles, positions, behaviour and pixels.
// Copied from _handoff/parity/parity.spec.ts and extended. Run with: pnpm test:e2e parity
import { test, expect, type Browser, type Locator, type Page, type TestInfo } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { LANGS, local, noWebGL, stubTurnstile, type Lang } from "./helpers";

const SITE = process.env.SITE_URL ?? "http://localhost:8788";
// PARITY_PROTOTYPE points the comparison at another copy of the prototype, for example the committed one while the
// working copy in _handoff/ is being edited.
const PROTO = pathToFileURL(process.env.PARITY_PROTOTYPE ?? path.resolve(import.meta.dirname, "../../_handoff/prototype/index.html")).href;

// "not-found" is the prototype's 404 page; on the site it is what any unknown address gets.
const ROUTES: { hash: string; path: string; acc: string }[] = [
  { hash: "home", path: "/", acc: "acid" },
  { hash: "travel-rule", path: "/case-studies/travel-rule", acc: "acid" },
  { hash: "kyc-kyb", path: "/case-studies/kyc-kyb", acc: "blue" },
  { hash: "compliance-suite", path: "/case-studies/compliance-suite", acc: "lilac" },
  { hash: "contact", path: "/contact", acc: "peach" },
  { hash: "privacy", path: "/privacy", acc: "acid" },
  { hash: "not-found", path: "/no-such-page", acc: "acid" },
];
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
];
const PROPS = ["fontSize", "fontWeight", "lineHeight", "letterSpacing", "color", "backgroundColor", "borderTopColor", "borderTopWidth", "borderRadius", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "textTransform", "textAlign", "opacity"] as const;
const SELECTOR = "h1,h2,h3,p,a,button,label,input,textarea,li,dt,dd,.glass,.contact,.faq,.hero-card,.hero-panel,.rail,.article,.toc,.card,.foot,.hdr,.art,.legal,.meta,.src,.bk,.bk-days,.bk-times,.bk-when,.bk-done,.lang,.lang-menu";

// The prototype makes up its free times from the clock. Both pages get the same clock (a Monday morning in Barcelona),
// and the site's /api/slots is answered with the prototype's own times, so the two calendars are the same.
const NOW = new Date("2026-12-21T07:00:00Z");
type Days = { at: string; slots: string[] }[];

// Freeze everything that moves, so both pages are compared in their settled state.
async function settle(page: Page) {
  await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}canvas{visibility:hidden!important}" });
  await page.evaluate(() => {
    document.querySelectorAll(".rv").forEach((e) => e.classList.add("in"));
    window.scrollTo(0, 0);
  });
  await page.evaluate(() => document.fonts.ready);
  // The prototype measures two things once, at render, with whichever font is active at that moment: the fitted size of
  // its diagram labels, and the height its FAQ reserves for the longest answer. If its web fonts have not arrived yet it
  // measures the fallback font, and where that font is wider (Linux) the numbers are wrong for the page as it ends up.
  // With the fonts in, its own code is run again: a resize makes it re-measure the FAQ and the side column, and its
  // fitSvgText is called on each diagram. The site re-measures by itself when fonts load, so both are read settled.
  // The prototype enlarges each drawing once, at render, with whichever font is active then; the site measures again when
  // its fonts are in. So the prototype's drawings are put back as they were and enlarged again, now that its fonts are in.
  await page.evaluate(() => {
    const grow = (window as unknown as { growArt?: (svg: Element) => void }).growArt;
    if (!grow || location.protocol !== "file:") return;
    document.querySelectorAll<SVGSVGElement & { _grown?: boolean }>(".art svg").forEach((svg) => {
      const card = svg.querySelector("[id^=card]"), host = card?.parentNode;
      if (!card || !host || !svg._grown) return;
      const wrap = [...host.children].find((k) => k !== card && k.tagName !== "defs");
      if (!wrap || wrap.id || wrap.tagName !== "g") return;
      // the travelling dots are already in the drawing; one that has not moved yet sits at 0,0 and must not be measured
      const dots = [...wrap.querySelectorAll<SVGCircleElement>("circle[style]")];
      dots.forEach((d) => { d.style.display = "none"; });
      while (wrap.firstChild) host.insertBefore(wrap.firstChild, wrap);
      wrap.remove(); svg._grown = false; delete svg.dataset.grow;
      grow(svg);
      dots.forEach((d) => { d.style.display = ""; });
    });
  });
  await page.evaluate(() => {
    window.dispatchEvent(new Event("resize"));
    const fit = (window as unknown as { fitSvgText?: (svg: Element) => void }).fitSvgText;
    if (fit && location.protocol === "file:") document.querySelectorAll(".art svg").forEach(fit);
  });
  // the site fits its labels again in the frame after a resize
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForTimeout(300);
}

async function dump(page: Page) {
  return page.evaluate(({ sel, props }) => {
    const out: Record<string, string | number>[] = [];
    const seen = new Map<string, number>();
    document.querySelectorAll(sel).forEach((e) => {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height) return;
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

/** The diagram labels, with the size fitSvgText() gave each one: a translated label that outgrows its box is shrunk, never below 60%. */
const labels = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll<SVGTSpanElement>(".art svg tspan")].map((t) => ({ text: t.textContent ?? "", size: t.style.fontSize ? parseFloat(t.style.fontSize) : 0 })));

/** Opens the prototype and the site on the same page, in the same language, with the same clock and the same free times. */
async function both(browser: Browser, vp: { width: number; height: number }, lang: Lang, r: { hash: string; path: string }) {
  const ctx = await browser.newContext({ viewport: vp, reducedMotion: "no-preference", timezoneId: "Europe/Madrid" });
  const proto = await ctx.newPage();
  const site = await ctx.newPage();
  for (const page of [proto, site]) {
    // The shaders are not compared (settle() hides every canvas) and are slow to draw without a GPU, as on CI: both pages run without WebGL.
    await noWebGL(page);
    await page.clock.setFixedTime(NOW);
  }
  // The prototype keeps its language in sessionStorage and translates itself; the site has one address per language.
  await proto.addInitScript((l) => { try { sessionStorage.setItem("lang", l); } catch { /* the prototype falls back to English */ } }, lang);
  await proto.goto(`${PROTO}#${r.hash}`);
  expect(await proto.evaluate(() => document.documentElement.lang)).toBe(lang);
  const days = await proto.evaluate(() => (window as unknown as { bookDays: () => { at: Date; slots: Date[] }[] }).bookDays().map((d) => ({ at: d.at.toISOString(), slots: d.slots.map((t) => t.toISOString()) }))) as Days;
  await site.route("**/api/slots", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true, days }) }));
  await site.goto(`${SITE}${local(lang, r.path)}`);
  if (r.hash === "contact") await site.locator("[data-book] .bk-day").first().waitFor();
  return { ctx, proto, site, days };
}

/**
 * The pointer leaves an open menu: it must still be open 300 ms later and closed 400 ms later (the grace period is 350 ms).
 * The page's timers are held and moved forward by hand, so the check counts milliseconds on the page's own clock and
 * does not race a slow machine. The page must have had page.clock.install() before it loaded.
 * The pointer is first settled inside the panel once its wipe has ended: while the panel is still clipped, a point on
 * it is not "inside" yet, and the grace period would start early.
 */
async function leavesAfterGrace(page: Page, menu: Locator, panel: Locator, message?: string) {
  await expect.poll(() => panel.evaluate((el) => getComputedStyle(el).clipPath), { message }).toMatch(/^inset\(0(px)?( 0(px)?)*\)$/);
  const box = (await panel.boundingBox())!;
  await page.mouse.move(box.x + 30, box.y + 24);
  await page.mouse.move(box.x + 32, box.y + 26);
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 20);
  await expect(menu, message).toHaveClass(/open/);
  await page.mouse.move(10, 500);
  await page.clock.runFor(300);
  await expect(menu, message).toHaveClass(/open/);
  await page.clock.runFor(100);
  await expect(menu, message).not.toHaveClass(/open/);
  await page.clock.resume();
}

/** Compares the two pages as they stand: every element's box and styles, the diagram labels, then the pixels. */
async function compare(proto: Page, site: Page, name: string, testInfo: TestInfo, park = true) {
  // the pointer is taken off the page, so that neither side is caught hovering a field (not for a menu that hovering keeps open)
  if (park) await Promise.all([proto.mouse.move(0, 0), site.mouse.move(0, 0)]);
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
  expect.soft(diffs, diffs.slice(0, 60).join("\n")).toEqual([]);
  // Diagram labels: the same text, and the same fitted size. The size is a measured number (the browser's text length
  // divided into the box), so it is compared within a twentieth of a pixel, not digit for digit.
  const [want, got] = [await labels(proto), await labels(site)];
  expect.soft(got.map((l) => l.text), "diagram labels").toEqual(want.map((l) => l.text));
  const sizes = want.flatMap((l, i) => (Math.abs(l.size - (got[i]?.size ?? -1)) > 0.05 ? [`${l.text}: ${got[i]?.size} vs ${l.size}`] : []));
  expect.soft(sizes, "fitted sizes of the diagram labels").toEqual([]);
  // The prototype screenshot is written as the baseline, then the site is compared against it.
  const file = `${name}.png`;
  const baseline = testInfo.snapshotPath(file);
  fs.mkdirSync(path.dirname(baseline), { recursive: true });
  fs.writeFileSync(baseline, await proto.screenshot({ fullPage: true }));
  expect(await site.screenshot({ fullPage: true })).toMatchSnapshot(file, { maxDiffPixelRatio: 0.01 });
}

for (const lang of LANGS) {
  for (const vp of VIEWPORTS) {
    for (const r of ROUTES) {
      test(`styles, layout and pixels match: ${local(lang, r.path)} @${vp.width}`, async ({ browser }, testInfo) => {
        const { ctx, proto, site } = await both(browser, vp, lang, r);
        expect(await site.evaluate(() => [document.documentElement.lang, document.documentElement.dataset.acc])).toEqual([lang, r.acc]);
        expect(await proto.evaluate(() => document.documentElement.dataset.acc)).toBe(r.acc);
        await compare(proto, site, `${lang}-${r.hash}-${vp.width}`, testInfo);
        await ctx.close();
      });
    }

    test(`booking steps match: ${local(lang, "/contact")} @${vp.width}`, async ({ browser }, testInfo) => {
      const { ctx, proto, site } = await both(browser, vp, lang, { hash: "contact", path: "/contact" });
      await stubTurnstile(site);
      await site.route("**/api/book", (route) => route.fulfill({ status: 201, contentType: "application/json", body: '{"ok":true}' }));
      const each = (fn: (page: Page) => Promise<unknown>) => Promise.all([fn(proto), fn(site)]);

      // another day: only the list of times changes
      await each((page) => page.locator("[data-book] .bk-day:not([disabled])").nth(1).click());
      await compare(proto, site, `${lang}-book-day-${vp.width}`, testInfo);

      // the details step
      await each((page) => page.locator("[data-book] .bk-time").nth(2).click());
      await each((page) => page.locator("[data-book] form").waitFor());
      await compare(proto, site, `${lang}-book-details-${vp.width}`, testInfo);

      // an incomplete form: the same message in the same place
      await each((page) => page.locator("[data-book] button[type=submit]").click());
      await each((page) => expect(page.locator("[data-book] .status")).not.toHaveText(""));
      await compare(proto, site, `${lang}-book-invalid-${vp.width}`, testInfo);

      // booked
      await each(async (page) => {
        await page.locator("[data-book] input[name=name]").fill("Ada Lovelace");
        await page.locator("[data-book] input[name=email]").fill("ada@example.com");
        await page.locator("[data-book] button[type=submit]").click();
        await page.locator("[data-book] .bk-done").waitFor();
      });
      // Intended differences, from the brief: the site has no "Prototype: nothing was booked." line. The prototype's copy of it
      // is taken out here, and the space it left above the button (22 px) is kept, as the site keeps it.
      await proto.evaluate(() => {
        document.querySelector(".bk-proto")?.remove();
        document.head.append(Object.assign(document.createElement("style"), { textContent: ".bk-done p:last-of-type{margin-bottom:22px}" }));
      });
      // The site moves focus to "Book another time" for keyboard and screen-reader users; the prototype leaves it nowhere.
      await each((page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur()));
      await compare(proto, site, `${lang}-book-done-${vp.width}`, testInfo);
      await ctx.close();
    });

    test(`language menu matches: ${local(lang, "/")} @${vp.width}`, async ({ browser }, testInfo) => {
      const { ctx, proto, site } = await both(browser, vp, lang, { hash: "home", path: "/" });
      for (const page of [proto, site]) {
        await page.locator(".lang-btn").click();
        await expect(page.locator(".lang")).toHaveClass(/open/);
        await expect(page.locator(".lang-btn")).toHaveAttribute("aria-expanded", "true");
      }
      const menu = (page: Page) => page.locator(".lang-menu [data-lang]").evaluateAll((els) => els.map((el) => `${(el as HTMLElement).dataset.lang}|${el.textContent}|${el.getAttribute("aria-checked")}|${getComputedStyle(el).visibility}`));
      expect(await menu(site)).toEqual(await menu(proto));
      await compare(proto, site, `${lang}-lang-menu-${vp.width}`, testInfo, false);
      await ctx.close();
    });
  }
}

test.describe("behaviour matches the prototype", () => {
  test("client navigation: starts at the top, closes menus, sets accent and background", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${SITE}/`);
    const pages = ROUTES.filter((x) => x.hash !== "not-found");
    const stops: { hash: string; path: string; acc: string; lang: Lang }[] = LANGS.flatMap((lang) => pages.map((x) => ({ ...x, path: local(lang, x.path), lang })));
    for (const r of stops) {
      // a language is another address: one page of it is opened, then its links are followed
      if (r.lang !== "en" && r.hash === "home") await page.goto(`${SITE}${local(r.lang, "/contact")}`);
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
    // Corrected: the shaders are not under test here and are slow to draw without a GPU (as on CI), so WebGL is off.
    // Corrected again: the grace period is counted on the page's own clock (leavesAfterGrace), not against real time,
    // which a busy runner overran even with WebGL off.
    await noWebGL(page);
    await page.clock.install();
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
    await leavesAfterGrace(page, page.locator(".dd"), page.locator(".dd-menu"));
  });

  test("language menu opens like the case studies menu: stays open across the gap, then closes after the same grace period", async ({ page }) => {
    await noWebGL(page);
    await page.clock.install();
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const target of [PROTO, `${SITE}/`]) {
      await page.goto(target);
      await page.locator(".lang-btn").hover();
      await expect(page.locator(".lang")).toHaveClass(/open/);
      // across the gap between the button and the panel, once the panel's wipe has ended (a clipped panel is not under the pointer yet)
      await expect.poll(() => page.locator(".lang-menu").evaluate((el) => getComputedStyle(el).clipPath), { message: target }).toMatch(/^inset\(0(px)?( 0(px)?)*\)$/);
      const box = (await page.locator(".lang-menu").boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y - 10);
      await expect(page.locator(".lang"), target).toHaveClass(/open/);
      await leavesAfterGrace(page, page.locator(".lang"), page.locator(".lang-menu"), target);
      // while the case studies menu is open, the underline stays under "Case studies"
      await page.locator(".dd-link").hover();
      await expect(page.locator(".dd")).toHaveClass(/open/);
      const menu = (await page.locator(".dd-menu").boundingBox())!;
      await page.mouse.move(menu.x + 60, menu.y + 60);
      await expect.poll(async () => { const t = await page.locator(".tracer").boundingBox(), c = await page.locator(".dd-link .roll").boundingBox(); return t && c ? Math.abs(t.x - c.x) + Math.abs(t.width - c.width) : 99; }, { message: target }).toBeLessThan(2);
      await page.mouse.move(10, 500);
    }
  });

  test("the chevron sits 2 px from Case studies, as in the prototype", async ({ page }) => {
    await noWebGL(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    const gaps: number[] = [];
    for (const target of [PROTO, `${SITE}/`]) {
      await page.goto(target);
      await page.evaluate(() => document.fonts.ready);
      const [link, btn] = [await page.locator(".dd-link").boundingBox(), await page.locator(".dd-btn").boundingBox()];
      gaps.push(Math.round((btn!.x - (link!.x + link!.width)) * 10) / 10);
    }
    expect(gaps[1]).toBe(gaps[0]);
    expect(gaps[0]).toBe(2);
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
