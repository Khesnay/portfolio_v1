import { expect, test, type Page } from "@playwright/test";
import { ROUTES, stubSlots } from "./helpers";

/** Opens the language menu with the mouse. A click only ever opens it, so it is safe to try again while a page that has just loaded is still starting. */
async function pick(page: Page, name: string) {
  const item = page.getByRole("menuitemradio", { name });
  await expect(async () => { await page.locator(".lang-btn").click(); await expect(item).toBeVisible({ timeout: 1000 }); }).toPass({ timeout: 20_000 });
  await item.click();
}

test.describe("language button", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("is a 44 px round button after Contact me, showing the page's language", async ({ page }) => {
    for (const [path, code, name] of [["/", "EN", "EN, Language: English"], ["/fr", "FR", "FR, Langue: Français"], ["/es/contact", "ES", "ES, Idioma: Español"]] as const) {
      await stubSlots(page);
      await page.goto(path);
      const btn = page.locator(".lang-btn");
      await expect(btn).toHaveText(code);
      await expect(btn).toHaveAttribute("aria-label", name);
      const [b, cta] = [await btn.boundingBox(), await page.locator(".hdr .actions .btn.primary").boundingBox()];
      expect([Math.round(b!.width), Math.round(b!.height)]).toEqual([44, 44]);
      expect(await btn.evaluate((el) => parseFloat(getComputedStyle(el).borderRadius))).toBeGreaterThanOrEqual(22);
      expect(b!.x).toBeGreaterThan(cta!.x + cta!.width - 1);
    }
  });

  test("opens on click and from the keyboard, lists the three languages, and Escape closes it", async ({ page }) => {
    await page.goto("/");
    const btn = page.locator(".lang-btn"), menu = page.locator(".lang-menu");
    await expect(btn).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeHidden();
    await btn.focus();
    await page.keyboard.press("Enter");
    await expect(btn).toHaveAttribute("aria-expanded", "true");
    await expect(menu.getByRole("menuitemradio")).toHaveText(["English", "Français", "Español"]);
    await expect(menu.getByRole("menuitemradio", { name: "English" })).toHaveAttribute("aria-checked", "true");
    await expect(menu.getByRole("menuitemradio", { name: "English" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(btn).toHaveAttribute("aria-expanded", "false");
    await expect(btn).toBeFocused();
    await expect(menu).toBeHidden();
    // a click opens it; a click elsewhere closes it
    await btn.click();
    await expect(menu.getByRole("menuitemradio").last()).toBeVisible();
    await page.mouse.click(300, 600);
    await expect(btn).toHaveAttribute("aria-expanded", "false");
  });

  test("opens on hover, with the items sliding in like the Case studies menu", async ({ page }) => {
    await page.goto("/");
    await page.locator(".lang-btn").hover();
    await expect(page.locator(".lang")).toHaveClass(/open/);
    // the same wipe down and the same slide for the items as the Case studies menu, each read while its menu is open
    const wipe = (sel: string) => page.locator(sel).evaluate((el) => { const c = getComputedStyle(el); return [c.transitionProperty, c.transitionDuration].join(" | "); });
    const slide = (sel: string) => page.locator(sel).evaluate((el) => { const c = getComputedStyle(el); return [c.transitionProperty.split(", ").slice(0, 2), c.transitionDuration.split(", ").slice(0, 2), c.transitionDelay.split(", ").slice(0, 2)].join(" | "); });
    const lang = [await wipe(".lang-menu"), await slide(".lang-menu button:nth-child(2)")];
    const delays = await page.locator(".lang-menu button").evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el).transitionDelay)));
    expect(delays[0]!).toBeLessThan(delays[1]!);
    expect(delays[1]!).toBeLessThan(delays[2]!);
    await page.locator(".dd-link").hover();
    await expect(page.locator(".dd")).toHaveClass(/open/);
    expect(lang).toEqual([await wipe(".dd-menu"), await slide(".dd-menu a:nth-child(2)")]);
  });

  for (const r of ROUTES.filter((r) => r.lang === "en")) {
    test(`choosing a language on ${r.name} goes to the same page in that language`, async ({ page }) => {
      await stubSlots(page);
      await page.goto(r.path);
      await pick(page, "Français");
      await expect(page).toHaveURL(new RegExp(`/fr${r.path === "/" ? "" : r.path}$`));
      await expect(page.locator("html")).toHaveAttribute("lang", "fr");
      await expect(page.locator(".lang-btn")).toHaveText("FR");
      await expect(page.locator("html")).toHaveAttribute("data-acc", r.accent);
      await pick(page, "Español");
      await expect(page).toHaveURL(new RegExp(`/es${r.path === "/" ? "" : r.path}$`));
      await expect(page.locator("html")).toHaveAttribute("lang", "es");
      await pick(page, "English");
      await expect(page).toHaveURL(new RegExp(`${r.path === "/" ? "/" : r.path}$`));
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
    });
  }

  test("keeps the scroll position, and the section in the address", async ({ page }) => {
    await page.goto("/case-studies/travel-rule");
    await page.evaluate(() => scrollTo({ top: 1400, behavior: "instant" }));
    await pick(page, "Français");
    await expect(page).toHaveURL(/\/fr\/case-studies\/travel-rule$/);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(1400);
    // only once: a later visit to the page starts at the top
    await page.reload();
    await page.goto("/fr/case-studies/kyc-kyb");
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

  test("choosing the current language changes nothing", async ({ page }) => {
    await page.goto("/fr/privacy");
    let loads = 0;
    page.on("load", () => loads++);
    await pick(page, "Français");
    await page.waitForTimeout(300);
    expect(loads).toBe(0);
    await expect(page).toHaveURL(/\/fr\/privacy$/);
    await expect(page.locator(".lang-btn")).toHaveAttribute("aria-expanded", "false");
  });

  test("links inside a language stay in it, without a full page load", async ({ page }) => {
    await page.goto("/fr");
    await page.evaluate(() => ((window as unknown as { __kept: boolean }).__kept = true));
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Contact" }).click();
    await expect(page).toHaveURL(/\/fr\/contact$/);
    await page.locator("#contact-page .consent a").click();
    await expect(page).toHaveURL(/\/fr\/privacy$/);
    await expect(page.locator("h1")).toHaveText("Confidentialité");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Études de cas" }).click();
    await expect(page).toHaveURL(/\/fr\/case-studies\/travel-rule$/);
    expect(await page.evaluate(() => (window as unknown as { __kept?: boolean }).__kept)).toBe(true);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  });
});

test.describe("language button on mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("sits beside Menu and works by touch-sized taps", async ({ page }) => {
    await page.goto("/case-studies/kyc-kyb");
    const [lang, menu] = [await page.locator(".lang-btn").boundingBox(), await page.getByRole("button", { name: "Menu" }).boundingBox()];
    expect(Math.abs(lang!.y + lang!.height / 2 - (menu!.y + menu!.height / 2))).toBeLessThan(2);
    expect(Math.abs(menu!.x - (lang!.x + lang!.width))).toBeLessThan(24);
    expect(lang!.width).toBeGreaterThanOrEqual(44);
    await page.locator(".lang-btn").click();
    const items = page.getByRole("menuitemradio");
    await expect(items.last()).toBeVisible();
    for (const b of await items.all()) { const box = await b.boundingBox(); expect(box!.x).toBeGreaterThanOrEqual(0); expect(box!.x + box!.width).toBeLessThanOrEqual(390); }
    await items.nth(2).click();
    await expect(page).toHaveURL(/\/es\/case-studies\/kyc-kyb$/);
    await expect(page.getByRole("button", { name: "Menú" })).toBeVisible();
  });
});

test.describe("no automatic redirect by browser language", () => {
  for (const locale of ["fr-FR", "es-ES"]) {
    test(`a ${locale} browser asking for / gets the English page`, async ({ browser }) => {
      const ctx = await browser.newContext({ locale });
      const page = await ctx.newPage();
      const res = await page.goto("/");
      expect(res?.status()).toBe(200);
      expect(res?.request().redirectedFrom()).toBeNull();
      await page.waitForTimeout(500);
      await expect(page).toHaveURL(/:\d+\/$/);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.locator("h1")).toHaveText("From the screen to the system behind it");
      await ctx.close();
    });
  }

  test("the text is in the page as served: French and Spanish need no script", async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto("/fr/contact");
    await expect(page.locator("#contact-page form button[type=submit]")).toHaveText("Envoyer");
    await expect(page.locator("#book h2")).toHaveText("Réserver un appel.");
    await page.goto("/es/case-studies/kyc-kyb");
    await expect(page.locator("h1")).toHaveText("KYC y KYB");
    expect(await page.locator(".rail .art svg").innerHTML()).not.toContain(">IDENTIFY<");
    await ctx.close();
  });
});
