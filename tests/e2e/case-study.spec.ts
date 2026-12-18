import { expect, test } from "@playwright/test";

test.describe("case study at desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("uses one h1, h2 for sections and h3 for subsections", async ({ page }) => {
    await page.goto("/case-studies/travel-rule");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator(".article h2")).toHaveCount(4);
    await expect(page.locator(".article h3")).toHaveCount(5);
    await expect(page.locator(".rail")).toHaveCSS("position", "sticky");
  });

  test("the scroll index has a bar per section and subsection and marks the one in view", async ({ page }) => {
    await page.goto("/case-studies/travel-rule");
    const toc = page.getByRole("navigation", { name: "On this page" });
    await expect(toc.locator("a")).toHaveCount(9);
    await expect(toc.locator("a.on")).toHaveCount(1);
    await expect(toc.locator("a.on")).toHaveText("What the Travel Rule is");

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
