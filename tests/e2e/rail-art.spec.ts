// The side column, the diagrams, the booking panel and the home hero, as the prototype of 19 Dec (second update) has them.
// The parity test compares the pages with the prototype; these state the rules themselves.
import { expect, test, type Page } from "@playwright/test";
import { LANGS, local, noWebGL, stubSlots } from "./helpers";

const CASES = ["travel-rule", "kyc-kyb", "compliance-suite"] as const;
const settle = (page: Page) => page.evaluate(async () => { await document.fonts.ready; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); });
const railClasses = (page: Page) => page.locator(".rail").evaluate((el) => ["tight", "noart", "free"].filter((c) => el.classList.contains(c)));

test.beforeEach(async ({ page }) => { await noWebGL(page); });

test.describe("side column", () => {
  for (const lang of LANGS) for (const slug of CASES) {
    test(`${lang} ${slug}: the title stays put under the menu and the contents list ends above the fold`, async ({ page }) => {
      for (const [width, height] of [[1440, 720], [1440, 800], [1200, 919], [1440, 1000], [1920, 1100]] as const) {
        await page.setViewportSize({ width, height });
        await page.goto(local(lang, `/case-studies/${slug}`));
        await settle(page);
        const tops: number[] = [];
        for (const y of [0, 6, 300, 2000]) {
          const m = await page.evaluate(async (top) => {
            scrollTo({ top, behavior: "instant" });
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            const rect = (s: string) => document.querySelector(s)!.getBoundingClientRect();
            return { scrolled: scrollY, title: rect(".rail h1").top, header: rect(".hdr").bottom, list: rect(".rail .toc").bottom };
          }, y);
          const at = `${width}x${height} at ${y}px`;
          expect(m.scrolled, at).toBe(y);
          expect(m.title - m.header, at).toBeGreaterThanOrEqual(24);
          expect(height - m.list, at).toBeGreaterThanOrEqual(20);
          tops.push(m.title);
        }
        expect(Math.max(...tops) - Math.min(...tops), `${width}x${height}: title tops ${tops.join(", ")}`).toBeLessThan(0.5);
      }
    });
  }

  for (const slug of CASES) {
    test(`${slug}: packs the list first, then drops the illustration, before anything is cut`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 800 });
      await page.goto(`/case-studies/${slug}`);
      await settle(page);
      expect(await railClasses(page)).toEqual(["tight"]);
      await expect(page.locator(".rail > .art")).toBeVisible();

      await page.setViewportSize({ width: 1440, height: 620 });
      await page.goto(`/case-studies/${slug}`);
      await settle(page);
      await expect(page.locator(".rail > .art")).toBeHidden();
      await expect(page.locator(".rail")).toHaveCSS("position", "sticky");
      const cut = await page.evaluate(() => { const r = document.querySelector(".rail")!.getBoundingClientRect(), h = document.querySelector(".hdr")!.getBoundingClientRect(); return { top: r.top - h.bottom, bottom: innerHeight - r.bottom }; });
      expect(cut.top).toBeGreaterThanOrEqual(24);
      expect(cut.bottom).toBeGreaterThanOrEqual(20);
    });
  }

  test("on a very short screen the column is not sticky and scrolls with the page", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 560 });
    await page.goto("/case-studies/travel-rule");
    await settle(page);
    expect(await railClasses(page)).toEqual(["free"]);
    await expect(page.locator(".rail")).toHaveCSS("position", "static");
  });

  test("the fit is the prototype's, with and without reduced motion", async ({ browser }) => {
    // The prototype measures the packed column as the list's 8 px top margin starts easing away, so it counts them;
    // under reduced motion nothing eases. Read from the prototype on the Travel Rule page (illustration height, row height).
    const PROTOTYPE = { "no-preference": { 800: ["tight", "223px", ""], 720: ["tight", "143px", ""], 620: ["tight noart", "360px", "14px"], 560: ["free", "", ""] }, reduce: { 800: ["tight", "231px", ""], 720: ["tight", "151px", ""], 620: ["tight noart", "360px", "15px"], 560: ["tight noart", "360px", "8px"] } } as const;
    for (const motion of ["no-preference", "reduce"] as const) for (const [height, want] of Object.entries(PROTOTYPE[motion])) {
      const context = await browser.newContext({ viewport: { width: 1440, height: Number(height) }, reducedMotion: motion });
      const page = await context.newPage();
      await noWebGL(page);
      await page.goto("/case-studies/travel-rule");
      await settle(page);
      const got = await page.locator(".rail").evaluate((el) => [["tight", "noart", "free"].filter((c) => el.classList.contains(c)).join(" "), el.style.getPropertyValue("--art-h"), el.style.getPropertyValue("--tick")]);
      expect(got, `${motion} at ${height}px`).toEqual([...want]);
      await context.close();
    }
  });

  test("is fitted before the page's script has run", async ({ browser }) => {
    // no JavaScript from the site: only the short script written into the page, straight after the column, can have fitted it
    const context = await browser.newContext({ viewport: { width: 1440, height: 800 } });
    const page = await context.newPage();
    await page.route("**/_next/static/**/*.js", (route) => route.abort());
    await page.goto("/case-studies/travel-rule", { waitUntil: "domcontentloaded" });
    expect(await railClasses(page)).toEqual(["tight"]);
    expect(await page.evaluate(() => innerHeight - document.querySelector(".rail .toc")!.getBoundingClientRect().bottom)).toBeGreaterThanOrEqual(20);
    const before = await page.locator(".rail").evaluate((el) => el.style.getPropertyValue("--art-h"));
    expect(before).toMatch(/^\d+px$/);
    // and the page's script, when it does run, leaves that fit alone: nothing moves when the page comes to life
    const live = await context.newPage();
    await noWebGL(live);
    await live.goto("/case-studies/travel-rule");
    await settle(live);
    expect(await live.locator(".rail").evaluate((el) => el.style.getPropertyValue("--art-h"))).toBe(before);
    expect(await railClasses(live)).toEqual(["tight"]);
    await context.close();
  });

  test("the packed list opens upwards on hover and on keyboard focus, and packs again after a click", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 800 });
    await page.goto("/case-studies/travel-rule");
    await settle(page);
    const toc = page.locator(".rail .toc");
    const measure = () => page.evaluate(() => { const t = document.querySelector(".rail .toc")!.getBoundingClientRect(), r = document.querySelector<HTMLElement>(".rail")!; return { top: t.top, bottom: t.bottom, height: t.height, rail: r.offsetHeight }; });
    const rows = await toc.locator("a").count();
    const packed = await measure();
    expect(packed.height).toBeLessThan(rows * 22);

    await toc.hover();
    await expect.poll(async () => (await measure()).height).toBeGreaterThanOrEqual(rows * 22);
    // while it opens, the rows grow and the list rises at the same pace: its bottom edge stays within a few px, and ends where it was
    expect(Math.abs((await measure()).bottom - packed.bottom)).toBeLessThan(8);
    await expect.poll(async () => Math.abs((await measure()).bottom - packed.bottom)).toBeLessThan(0.5);
    const open = await measure();
    expect(open.rail).toBe(packed.rail);
    expect(open.top).toBeGreaterThanOrEqual(0);
    expect(open.bottom).toBeLessThanOrEqual(800);

    // a click must not leave it open: the open state follows the pointer and keyboard focus, not focus as such
    await toc.locator("a").nth(1).click();
    await page.mouse.move(1200, 400);
    await expect.poll(async () => (await measure()).height).toBeLessThan(rows * 22);
    await expect.poll(async () => Math.abs((await measure()).bottom - packed.bottom)).toBeLessThan(0.5);

    // keyboard: Tab from the entry just clicked moves to the next one, with a visible focus
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement?.closest(".toc") !== null && document.activeElement!.matches(":focus-visible"))).toBe(true);
    await expect.poll(async () => (await measure()).height).toBeGreaterThanOrEqual(rows * 22);
    // (polled, as above: the easing may still be in its last frames)
    await expect.poll(async () => Math.abs((await measure()).bottom - packed.bottom)).toBeLessThan(0.5);
  });

  for (const width of [900, 390]) {
    test(`at ${width}px the column is left alone: not sticky, illustration at full width, no contents list`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.goto("/case-studies/travel-rule");
      await settle(page);
      await expect(page.locator(".rail")).toHaveCSS("position", "static");
      expect(await railClasses(page)).toEqual([]);
      expect(await page.locator(".rail").evaluate((el) => el.style.getPropertyValue("--art-h") + el.style.getPropertyValue("--tick"))).toBe("");
      const [rail, art] = [await page.locator(".rail").boundingBox(), await page.locator(".rail > .art").boundingBox()];
      expect(Math.abs(art!.width - Math.min(rail!.width, 559))).toBeLessThan(0.5);
      await expect(page.locator(".rail .toc")).toBeHidden();
    });
  }
});

test.describe("diagrams", () => {
  for (const lang of LANGS) {
    test(`${lang}: every drawing is enlarged inside its card, up to 15%, and never past the card's margin`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      const scales: number[] = [];
      for (const path of ["/", ...CASES.map((c) => `/case-studies/${c}`)]) {
        await page.goto(local(lang, path));
        await settle(page);
        // (one diagram, the small one on the KYC page, is drawn without a card and is left as it is)
        const arts = await page.evaluate(() => [...document.querySelectorAll<SVGSVGElement>(".art svg")].filter((svg) => svg.querySelector("[id^=card]")).map((svg) => {
          const card = svg.querySelector<SVGGraphicsElement>("[id^=card]")!, c = card.getBoundingClientRect();
          const unit = c.width / card.getBBox().width; // one drawing unit, in CSS px
          // what is drawn: every shape but the card and the travelling dots (which carry an inline opacity)
          const shapes = [...svg.querySelectorAll<SVGGraphicsElement>("path,rect,text,line,circle,ellipse,polygon,polyline")].filter((el) => el !== card && !el.closest("defs,clipPath") && !(el.tagName === "circle" && el.hasAttribute("style")));
          let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
          for (const el of shapes) { const q = el.getBoundingClientRect(); if (!q.width && !q.height) continue; l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); }
          return { name: svg.getAttribute("aria-label")!.slice(0, 40), grow: svg.dataset.grow ?? "", margin: Math.min(l - c.left, t - c.top, c.right - r, c.bottom - b) / unit };
        }));
        expect(arts.length, path).toBeGreaterThan(0);
        for (const a of arts) {
          const at = `${path}: ${a.name}`;
          // inside the card (stroke widths and font metrics reach a little past the geometry that was measured)
          expect(a.margin, at).toBeGreaterThan(8);
          if (a.grow) {
            const k = Number(a.grow);
            expect(k, at).toBeGreaterThan(1.005);
            expect(k, at).toBeLessThanOrEqual(1.15);
            // lower than 1.15 only where the drawing would otherwise come closer than 12 units to the card's edge
            if (k < 1.15) expect(a.margin, at).toBeLessThan(13);
            scales.push(k);
          }
        }
      }
      expect(Math.max(...scales)).toBe(1.15);
    });

    test(`${lang}: the "not reusable" label is centred in its pill and its line carries no travelling dot`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(local(lang, "/case-studies/travel-rule"));
      await settle(page);
      const line = page.locator(".article .art svg line").first();
      await line.scrollIntoViewIfNeeded();
      const label = await line.evaluate((ln) => {
        const text = ln.previousElementSibling as SVGTextElement, pill = text.previousElementSibling as SVGPathElement;
        const t = text.getBBox(), p = pill.getBBox();
        return { anchor: getComputedStyle(text).textAnchor, shrunk: text.querySelector("tspan")!.style.fontSize, off: Math.abs(t.x + t.width / 2 - (p.x + p.width / 2)), fits: t.x >= p.x && t.x + t.width <= p.x + p.width, lineX: Number(ln.getAttribute("x1")) };
      });
      expect(label.anchor).toBe("middle");
      expect(label.shrunk).toBe(""); // the label fitting leaves centred text alone
      expect(label.off).toBeLessThan(0.75);
      expect(label.fits).toBe(true);
      // the line is not a path, so no dot is made for it: over a second and a half (most of a dot's 1.8 s journey),
      // no travelling dot comes onto it below the arrow it joins
      const near = await line.evaluate(async (ln) => {
        const x = Number(ln.getAttribute("x1")), y1 = Number(ln.getAttribute("y1")), y2 = Number(ln.getAttribute("y2"));
        const lo = Math.min(y1, y2) + 8, hi = Math.max(y1, y2);
        const dots = [...ln.closest("svg")!.querySelectorAll<SVGCircleElement>("circle[style]")];
        let hits = 0; const end = performance.now() + 1500;
        while (performance.now() < end) {
          for (const d of dots) { const cx = Number(d.getAttribute("cx")), cy = Number(d.getAttribute("cy")); if (d.hasAttribute("cx") && Math.abs(cx - x) < 2 && cy > lo && cy < hi) hits++; }
          await new Promise((r) => requestAnimationFrame(r));
        }
        return { hits, dots: dots.length };
      });
      expect(near.dots).toBeGreaterThan(0);
      expect(near.hits).toBe(0);
    });
  }
});

test.describe("booking panel", () => {
  for (const width of [1440, 390]) {
    test(`at ${width}px it is the same panel as the message form above it`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await stubSlots(page);
      await page.goto("/contact");
      await expect(page.locator("#book .bk-day").first()).toBeVisible();
      await expect(page.locator("#book canvas")).toHaveCount(0);
      const [form, book] = [await page.locator("#contact-page").boundingBox(), await page.locator("#book .contact.book").boundingBox()];
      expect(Math.abs(book!.x - form!.x)).toBeLessThan(0.5);
      expect(Math.abs(book!.width - form!.width)).toBeLessThan(0.5);
      for (const prop of ["border-top-width", "border-top-color", "border-radius", "grid-template-columns"]) {
        expect(await page.locator("#book .contact.book").evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop), prop).toBe(await page.locator("#contact-page").evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop));
      }
    });
  }

  test("the halftone shader is left on the hero cards only", async ({ page }) => {
    for (const [path, count] of [["/contact", 0], ["/", 1], ["/no-such-page", 1]] as const) {
      await page.goto(path);
      await expect(page.locator("#ht, canvas.ht"), path).toHaveCount(count);
    }
  });
});

test.describe("home hero", () => {
  for (const [width, height] of [[1440, 900], [390, 844]] as const) {
    test(`at ${width}x${height} the card fills the screen below the header`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await settle(page);
      const card = await page.locator(".hero-card").boundingBox();
      expect(Math.abs(height - (card!.y + card!.height))).toBeLessThanOrEqual(30);
    });
  }

  test("the text card is capped at 715 px, the dimming layer is gone from the home hero and kept on the 404 card", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto("/");
    await settle(page);
    expect((await page.locator(".hero-panel").boundingBox())!.width).toBeLessThanOrEqual(715);
    await expect(page.locator(".hero-panel")).toHaveCSS("padding", "44px 40px");
    await expect(page.locator(".hero-panel h1")).toHaveCSS("font-size", "74px");
    expect(await page.locator(".hero-card").evaluate((el) => getComputedStyle(el, "::before").content)).toBe("none");
    await page.goto("/no-such-page");
    expect(await page.locator(".hero-card.nf").evaluate((el) => getComputedStyle(el, "::before").backgroundImage)).toContain("radial-gradient");
  });
});
