import { expect, test } from "@playwright/test";

test.describe("case study at desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("uses one h1, h2 for sections and h3 for subsections", async ({ page }) => {
    await page.goto("/case-studies/travel-rule");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator(".article h2")).toHaveText(["Travel Rule 101", "Why it exists", "How I built it", "What to take from it", "Sources"]);
    await expect(page.locator(".article h3")).toHaveCount(5);
    await expect(page.locator(".rail")).toHaveCSS("position", "sticky");
  });

  test("the scroll index has a bar per section and subsection and marks the one in view", async ({ page }) => {
    await page.goto("/case-studies/travel-rule");
    const toc = page.getByRole("navigation", { name: "On this page" });
    await expect(toc.locator("a")).toHaveCount(10);
    await expect(toc.locator("a.on")).toHaveCount(1);
    await expect(toc.locator("a.on")).toHaveText("Travel Rule 101");

    for (const id of ["why-it-exists", "refuse-rather-than-guess", "what-to-take-from-it"]) {
      await page.evaluate((target) => {
        const el = document.getElementById(target)!;
        scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight * 0.2, behavior: "instant" });
      }, id);
      await expect(toc.locator("a.on")).toHaveCount(1);
      await expect(toc.locator("a.on")).toHaveAttribute("href", `#${id}`);
    }
    // the active bar is 32px wide and its label is shown; other labels are hidden until hover
    await expect(toc.locator("a.on i")).toHaveCSS("width", "32px");
    await expect(toc.locator("a.on span")).toHaveCSS("opacity", "1");
    await expect(toc.locator("a:not(.on) span").first()).toHaveCSS("opacity", "0");
    await toc.hover();
    await expect(toc.locator("a:not(.on) span").first()).toHaveCSS("opacity", "1");
  });

  test("clicking a bar scrolls to that section", async ({ page }) => {
    await page.goto("/case-studies/kyc-kyb");
    const toc = page.getByRole("navigation", { name: "On this page" });
    await toc.locator('a[href="#how-i-built-it"]').click();
    await expect(page.locator("#how-i-built-it")).toBeInViewport();
    await expect(toc.locator("a.on")).toHaveAttribute("href", "#how-i-built-it");
  });

  test("More case studies shows the other two cases", async ({ page }) => {
    await page.goto("/case-studies/kyc-kyb");
    await expect(page.locator(".more .card h3")).toHaveText(["Travel Rule", "Compliance suite"]);
  });

  test("dots travel along the connectors", async ({ page }) => {
    await page.goto("/case-studies/travel-rule");
    const dot = page.locator(".rail .art svg circle[r='2.6']").first();
    await expect(dot).toBeAttached();
    const a = await dot.getAttribute("cx"), ay = await dot.getAttribute("cy");
    await page.waitForTimeout(400);
    expect([await dot.getAttribute("cx"), await dot.getAttribute("cy")]).not.toEqual([a, ay]);
    // each dot fades in at the start of its path and out at the end, as in the prototype
    const seen = new Set<string>();
    for (let i = 0; i < 12; i++) { seen.add(await dot.evaluate((el) => (el as SVGCircleElement).style.opacity)); await page.waitForTimeout(120); }
    expect(seen.size).toBeGreaterThan(2);
    expect([...seen].every((o) => Number(o) >= 0 && Number(o) <= 1)).toBe(true);
  });
});

test.describe("role, status and sources", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the side column gives the role under the intro, and Compliance suite its status with the wrench in the page accent", async ({ page }) => {
    await page.goto("/case-studies/travel-rule");
    const meta = page.locator(".rail dl.meta");
    await expect(meta.locator("dt")).toHaveText(["Role"]);
    const [intro, m] = [await page.locator(".rail .intro").boundingBox(), await meta.boundingBox()];
    expect(m!.y).toBeGreaterThan(intro!.y);

    await page.goto("/case-studies/compliance-suite");
    await expect(meta.locator("dt")).toHaveText(["Role", "Status"]);
    const status = meta.locator("dd").last();
    await expect(status).toHaveText("In development.");
    const accent = await page.evaluate(() => { const i = document.createElement("i"); i.style.color = "var(--acc)"; document.body.append(i); const c = getComputedStyle(i).color; i.remove(); return c; });
    await expect(status.locator("svg")).toHaveCSS("stroke", accent);
    await expect(status.locator("svg")).toHaveAttribute("aria-hidden", "true");
  });

  test("the sources open in a new tab, say so to screen readers, and fade to the accent on hover and focus", async ({ page }) => {
    await page.goto("/case-studies/kyc-kyb");
    const links = page.locator(".article ul.src a");
    expect(await links.count()).toBeGreaterThan(0);
    for (const a of await links.all()) {
      await expect(a).toHaveAttribute("target", "_blank");
      await expect(a).toHaveAttribute("rel", /noopener/);
      await expect(a).toHaveAttribute("href", /^https:\/\//);
      await expect(a.locator(".sr")).toHaveText("(opens in a new tab)");
      await expect(a.locator("svg")).toHaveAttribute("aria-hidden", "true");
    }
    const first = links.first();
    await first.scrollIntoViewIfNeeded();
    await expect(first).toHaveCSS("font-size", "15px");
    const accent = await page.evaluate(() => { const i = document.createElement("i"); i.style.color = "var(--acc)"; document.body.append(i); const c = getComputedStyle(i).color; i.remove(); return c; });
    await expect(first.locator("svg")).toHaveCSS("stroke", accent);
    // at rest: the text colour with a grey underline; on hover and focus both fade towards the accent
    const [resting, line] = await first.evaluate((el) => [getComputedStyle(el).color, getComputedStyle(el).textDecorationColor]);
    expect(line).not.toBe(accent);
    expect(await first.evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration))).toBeGreaterThan(0);
    // the list rises into place as it is revealed: hover once it has stopped, or the pointer is left below the link
    await expect.poll(async () => { const y = () => first.evaluate((el) => el.getBoundingClientRect().top); const a = await y(); await page.waitForTimeout(120); return Math.abs((await y()) - a); }).toBeLessThan(0.1);
    await first.hover();
    await expect(first).toHaveCSS("text-decoration-color", accent);
    await expect(first).not.toHaveCSS("color", resting);
    const hovered = await first.evaluate((el) => getComputedStyle(el).color);
    await page.mouse.move(0, 0);
    await expect(first).toHaveCSS("color", resting);
    await page.keyboard.press("Tab");
    await first.focus();
    await expect(first).toHaveCSS("text-decoration-color", accent);
    await expect(first).toHaveCSS("color", hovered);
    // the publisher sits below its link, in small capitals; then the note
    await expect(page.locator(".article ul.src li > span").first()).toHaveCSS("text-transform", "uppercase");
    await expect(page.locator(".article .src-note")).toContainText("Official texts, read on");
  });

  // (shorter windows, where the column is fitted or let go, are in rail-art.spec.ts)
  for (const height of [900, 620]) {
    test(`the scroll index is never cut off in a ${height}px window`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height });
      for (const slug of ["travel-rule", "compliance-suite"]) {
        await page.goto(`/case-studies/${slug}`);
        const rail = page.locator(".rail"), toc = page.getByRole("navigation", { name: "On this page" });
        // far down the article, where the side column is stuck
        await page.evaluate(() => scrollTo({ top: document.querySelector<HTMLElement>(".article")!.offsetHeight * 0.6, behavior: "instant" }));
        await page.waitForTimeout(200);
        // the column is fitted to the window, so that its end, where the index is, stays in view
        expect(await rail.evaluate((el) => getComputedStyle(el).position)).toBe("sticky");
        const t = await toc.boundingBox();
        expect(t!.y, slug).toBeGreaterThanOrEqual(0);
        expect(Math.floor(t!.y + t!.height), slug).toBeLessThanOrEqual(height);
      }
    });
  }
});

test.describe("case study below 1024px", () => {
  test.use({ viewport: { width: 1023, height: 900 } });

  test("is one column with no scroll index", async ({ page }) => {
    await page.goto("/case-studies/travel-rule");
    await expect(page.getByRole("navigation", { name: "On this page" })).toBeHidden();
    await expect(page.locator(".rail")).toHaveCSS("position", "static");
    const rail = await page.locator(".rail").boundingBox(), article = await page.locator(".article").boundingBox();
    expect(article!.y).toBeGreaterThan(rail!.y + rail!.height - 1);
  });
});
