import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { LANGS, NOT_FOUND, ROUTES, WIDTHS, local, revealAll, stubSlots } from "./helpers";

for (const width of WIDTHS) {
  test.describe(`at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (const route of ROUTES) {
      test(`${route.name} renders, fits the viewport and passes axe`, async ({ page }) => {
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(e.message));
        // the booking section asks for times; the local Worker has no key, so the test answers for it
        await stubSlots(page);
        const res = await page.goto(route.path);
        expect(res?.status()).toBe(200);
        await expect(page.locator("html")).toHaveAttribute("lang", route.lang);
        await expect(page).toHaveTitle(route.title);
        await expect(page.locator("h1")).toHaveCount(1);
        await expect(page.locator("html")).toHaveAttribute("data-acc", route.accent);
        // one canonical per language, and the same page in the three languages plus x-default (English)
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://khsdigital.com${route.path === "/" ? "" : route.path}`);
        for (const lang of LANGS) {
          const to = local(lang, route.plain);
          await expect(page.locator(`link[rel="alternate"][hreflang="${lang}"]`)).toHaveAttribute("href", `https://khsdigital.com${to === "/" ? "" : to}`);
        }
        await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute("href", `https://khsdigital.com${route.plain === "/" ? "" : route.plain}`);
        await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", new RegExp(`/og/${route.lang === "en" ? "" : route.lang + "-"}${route.page}\\.png$`));
        if (route.page === "contact") await expect(page.locator(".bk-time").first()).toBeVisible();

        await revealAll(page);
        // let the reveal transitions finish, so axe measures settled colours
        await page.waitForTimeout(1600);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow).toBeLessThanOrEqual(0);

        const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
        // Known and accepted for parity: the prototype sets its small labels in --ink3 (the form labels, the footer copyright,
        // the labels of the role and booking facts, a source's publisher, the date of the privacy notice). At 44% opacity that is
        // below the 4.5:1 contrast WCAG AA asks of small text. Only text in exactly that colour is let through; everything else must pass.
        const ink3 = await page.evaluate(() => { const i = document.createElement("i"); i.style.color = "var(--ink3)"; document.body.append(i); const c = getComputedStyle(i).color; i.remove(); return c; });
        const found: string[] = [];
        for (const v of axe.violations) for (const n of v.nodes) {
          const target = n.target.join(" ");
          if (v.id === "color-contrast" && (await page.locator(target).first().evaluate((el) => getComputedStyle(el).color)) === ink3) continue;
          found.push(`${v.id}: ${target}`);
        }
        expect(found).toEqual([]);
        expect(errors).toEqual([]);
      });
    }
  });
}

for (const lang of LANGS) {
  test(`an unknown ${lang} path gets the 404 page in that language, with a real 404 status and noindex`, async ({ page }) => {
    for (const path of ["/no-such-page", "/case-studies/no-such-case", "/a/b/c"]) {
      const res = await page.goto(local(lang, path));
      expect(res?.status(), path).toBe(404);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
    }
    await expect(page).toHaveTitle(NOT_FOUND[lang]);
    await expect(page.locator('meta[name="robots"]').last()).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    const main = page.locator("main");
    await expect(main.locator(".hero-card.nf canvas.ht")).toHaveCount(1);
    await expect(main.locator(".eyebrow")).toHaveText("404");
    await expect(main.locator("h1")).toHaveText({ en: "Page not found.", fr: "Page introuvable.", es: "Página no encontrada." }[lang]);
    await expect(main.locator(".ctas a").first()).toHaveAttribute("href", local(lang, "/"));
    await expect(main.locator(".ctas a").last()).toHaveAttribute("href", local(lang, "/contact"));
    // the page keeps the address the visitor asked for, and its links work
    await main.locator(".ctas a").last().click();
    await expect(page).toHaveURL(new RegExp(`${local(lang, "/contact")}$`));
    await expect(page.locator("h1")).toHaveCount(1);
  });
}

test("the 404 page says so in English: Back to home and Contact", async ({ page }) => {
  await page.goto("/no-such-page");
  const main = page.locator("main");
  await expect(main.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
  await expect(main.getByRole("link", { name: "Contact" })).toHaveAttribute("href", "/contact");
  await expect(main).toContainText("The address may be mistyped, or the page has moved.");
});

test("the page used to build the 404 pages is not a page of its own", async ({ request }) => {
  for (const p of ["/not-found-page", "/fr/not-found-page", "/es/not-found-page"]) expect((await request.get(p)).status(), p).toBe(404);
});

test("the sitemap lists every page in the three languages, and no 404 page", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(locs.sort()).toEqual(ROUTES.map((r) => `https://khsdigital.com${r.path === "/" ? "" : r.path}`).sort());
  expect(xml).toContain('hreflang="fr"');
  expect(xml).toContain('hreflang="es"');
  expect(xml).not.toMatch(/not-found|404/);
});

test("the footer's Privacy link opens the privacy page, with the prototype's text", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Privacy" }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.locator("main .legal h1")).toHaveText("Privacy");
  await expect(page.locator("main .legal h2")).toHaveText(["Who is responsible", "What I collect", "Why, and on what basis", "Who receives it", "Bot protection, statistics and cookies", "How long I keep it", "Your rights", "Complaints", "Changes"]);
});

test("/book goes to the booking section of the contact page, in each language", async ({ page }) => {
  await stubSlots(page);
  for (const lang of LANGS) {
    await page.goto(local(lang, "/book"));
    await expect(page).toHaveURL(new RegExp(`${local(lang, "/contact")}#book$`));
    await expect(page.locator("#book")).toBeInViewport();
  }
});

test("the handoff folder is not served", async ({ request }) => {
  for (const p of ["/_handoff/prototype/index.html", "/handoff/prototype/index.html"]) expect((await request.get(p)).status()).toBe(404);
});

test("the home page carries the Person structured data and never the full name", async ({ page }) => {
  await page.goto("/");
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
  expect(ld).toMatchObject({ "@type": "Person", name: "Max", url: "https://khsdigital.com", jobTitle: "Software engineer" });
  await page.goto("/fr");
  expect(JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}")).toMatchObject({ name: "Max", jobTitle: "Ingénieur logiciel" });
  await page.goto("/");
  expect(ld.sameAs).toEqual(["https://www.linkedin.com/in/maximilien-k-avit", "https://github.com/Khesnay"]);
  const html = (await page.content()).replace(/maximilien-k-avit/g, "");
  expect(html).not.toMatch(/Maximilien|Avit\b/);
});

for (const lang of LANGS) test(`every ${lang} illustration has alt text and unique ids, even when it appears twice`, async ({ page }) => {
  await page.goto(local(lang, "/case-studies/travel-rule"));
  const svgs = page.locator(".art svg");
  const n = await svgs.count();
  expect(n).toBeGreaterThanOrEqual(5);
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
