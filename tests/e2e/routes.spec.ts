import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { ROUTES, WIDTHS, revealAll } from "./helpers";

for (const width of WIDTHS) {
  test.describe(`at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (const route of ROUTES) {
      test(`${route.name} renders, fits the viewport and passes axe`, async ({ page }) => {
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(e.message));
        const res = await page.goto(route.path);
        expect(res?.status()).toBe(200);
        await expect(page).toHaveTitle(route.title);
        await expect(page.locator("h1")).toHaveCount(1);
        await expect(page.locator("html")).toHaveAttribute("data-acc", route.accent);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://khsdigital.com${route.path === "/" ? "" : route.path}`);

        await revealAll(page);
        // let the reveal transitions finish, so axe measures settled colours
        await page.waitForTimeout(1600);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow).toBeLessThanOrEqual(0);

        const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
        // Known and accepted for parity: the prototype sets the form labels, the email hint and the footer copyright in --ink3
        // (44% opacity), which is below the 4.5:1 contrast that WCAG AA asks of small text. Everything else must pass.
        const ink3 = (target: string) => target === ".copy" || /^label\[for=/.test(target) || /emh$/.test(target);
        const found = axe.violations.flatMap((v) => v.nodes.filter((n) => !(v.id === "color-contrast" && ink3(n.target.join(" ")))).map((n) => `${v.id}: ${n.target.join(" ")}`));
        expect(found).toEqual([]);
        expect(errors).toEqual([]);
      });
    }
  });
}

test("an unknown path gets the 404 page, with noindex and links home and to contact", async ({ page }) => {
  const res = await page.goto("/no-such-page");
  expect(res?.status()).toBe(404);
  await expect(page).toHaveTitle("Page not found | Max");
  await expect(page.locator('meta[name="robots"]').last()).toHaveAttribute("content", /noindex/);
  const main = page.locator("main");
  await expect(main.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
  await expect(main.getByRole("link", { name: "Contact" })).toHaveAttribute("href", "/contact");
});

test("the handoff folder is not served", async ({ request }) => {
  for (const p of ["/_handoff/prototype/index.html", "/handoff/prototype/index.html"]) expect((await request.get(p)).status()).toBe(404);
});

test("the home page carries the Person structured data and never the full name", async ({ page }) => {
  await page.goto("/");
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
  expect(ld).toMatchObject({ "@type": "Person", name: "Max", url: "https://khsdigital.com", jobTitle: "Software engineer" });
  expect(ld.sameAs).toEqual(["https://www.linkedin.com/in/maximilien-k-avit", "https://github.com/Khesnay"]);
  const html = (await page.content()).replace(/maximilien-k-avit/g, "");
  expect(html).not.toMatch(/Maximilien|Avit\b/);
});

test("every illustration has alt text and unique ids, even when it appears twice", async ({ page }) => {
  await page.goto("/case-studies/travel-rule");
  const svgs = page.locator(".art svg");
  const n = await svgs.count();
  expect(n).toBeGreaterThan(5);
  for (let i = 0; i < n; i++) expect((await svgs.nth(i).getAttribute("aria-label"))?.length).toBeGreaterThan(20);
  const dupes = await page.evaluate(() => {
    const ids = [...document.querySelectorAll("[id]")].map((e) => e.id);
    return ids.filter((id, i) => ids.indexOf(id) !== i);
  });
  expect(dupes).toEqual([]);
});

test("footer links open LinkedIn and GitHub in a new tab", async ({ page }) => {
  await page.goto("/");
  const foot = page.locator("footer");
  await expect(foot.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("href", "https://www.linkedin.com/in/maximilien-k-avit");
  await expect(foot.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("target", "_blank");
  await expect(foot.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", "https://github.com/Khesnay");
  await expect(foot).toContainText("© 2026 Max");
});
