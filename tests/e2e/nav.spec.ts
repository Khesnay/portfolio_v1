import { expect, test, type Locator } from "@playwright/test";
import { noWebGL } from "./helpers";

test.describe("desktop nav", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("Case studies goes to the first case study and marks the current section", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    await nav.getByRole("link", { name: "Case studies" }).click();
    await expect(page).toHaveURL(/\/case-studies\/travel-rule$/);
    await expect(nav.getByRole("link", { name: "Case studies" })).toHaveAttribute("aria-current", "page");
    await expect(page.locator("h1")).toHaveText("Travel Rule");
  });

  test("the dropdown works from the keyboard, and Escape closes it", async ({ page }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Show the case studies" });
    const menu = page.locator("#dd-menu");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeHidden();
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(menu.getByRole("link")).toHaveCount(3);
    await expect(menu.getByRole("link").first()).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(menu.getByRole("link").first()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toBeFocused();
    await expect(menu).toBeHidden();

    // with a mouse, hovering opens the menu (as in the prototype)
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Case studies" }).hover();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await menu.getByRole("link", { name: /KYC and KYB/ }).click();
    await expect(page).toHaveURL(/\/case-studies\/kyc-kyb$/);
    await expect(page.locator("html")).toHaveAttribute("data-acc", "blue");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  test("the dropdown opens on hover and the tracer follows the hovered link", async ({ page }) => {
    await noWebGL(page); // the tracer's slide needs frames, which the WebGL background takes on a machine without a GPU
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    await nav.getByRole("link", { name: "Case studies" }).hover();
    await expect(page.getByRole("button", { name: "Show the case studies" })).toHaveAttribute("aria-expanded", "true");
    const contact = nav.getByRole("link", { name: "Contact" });
    await contact.hover();
    await expect
      .poll(async () => {
        const t = await page.locator(".tracer").boundingBox(), c = await contact.locator(".roll").boundingBox();
        return t && c ? Math.abs(t.x - c.x) + Math.abs(t.width - c.width) : 99;
      })
      .toBeLessThan(2);
  });

  test("a page that opens already scrolled gets the header backdrop at once", async ({ page }) => {
    await page.goto("/case-studies/travel-rule#why-it-exists");
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(8);
    await expect(page.locator(".hdr")).toHaveClass(/scrolled/);
  });

  test("a new page starts at the top, in its own accent", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => scrollTo(0, 900));
    await page.getByRole("contentinfo").getByRole("link", { name: "Contact" }).click();
    await expect(page).toHaveURL(/\/contact$/);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await expect(page.locator("html")).toHaveAttribute("data-acc", "peach");
  });

  test("the mobile menu button is not shown", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Menu" })).toBeHidden();
  });
});

// As in the prototype, the closed sheet is not display:none: it sits above the viewport. On the site it is also inert.
const sheetClosed = async (sheet: Locator) => {
  await expect(sheet).not.toHaveClass(/open/);
  await expect(sheet).toHaveAttribute("inert", "");
  await expect.poll(() => sheet.evaluate((el) => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(0);
};
const sheetOpen = async (sheet: Locator) => {
  await expect(sheet).toHaveClass(/open/);
  await expect(sheet).not.toHaveAttribute("inert", "");
  await expect.poll(() => sheet.evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBe(0);
};

for (const width of [1023, 390]) {
  test.describe(`menu sheet at ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } });

    test("opens, traps focus, closes on Escape and returns focus", async ({ page }) => {
      await page.goto("/contact");
      await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();
      const menuBtn = page.getByRole("button", { name: "Menu" });
      const sheet = page.locator("#sheet");
      await sheetClosed(sheet);
      await menuBtn.focus();
      await page.keyboard.press("Enter");
      await sheetOpen(sheet);
      await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
      await expect(sheet.getByRole("button", { name: "Close" })).toBeFocused();

      // focus stays inside the sheet through a full cycle in both directions
      const count = await sheet.locator("a[href], button").count();
      for (let i = 0; i < count + 2; i++) {
        await page.keyboard.press("Tab");
        expect(await page.evaluate(() => !!document.activeElement?.closest("#sheet"))).toBe(true);
      }
      for (let i = 0; i < count + 2; i++) {
        await page.keyboard.press("Shift+Tab");
        expect(await page.evaluate(() => !!document.activeElement?.closest("#sheet"))).toBe(true);
      }

      await page.keyboard.press("Escape");
      await sheetClosed(sheet);
      await expect(menuBtn).toBeFocused();
      await expect(menuBtn).toHaveAttribute("aria-expanded", "false");
    });

    test("lists the three cases and navigates", async ({ page }) => {
      await page.goto("/");
      await page.getByRole("button", { name: "Menu" }).click();
      const sheet = page.locator("#sheet");
      await sheetOpen(sheet);
      await expect(sheet.locator("li.sub a")).toHaveText(["Travel Rule", "KYC and KYB", "Compliance suite"]);
      await sheet.getByRole("link", { name: "Compliance suite" }).click();
      await expect(page).toHaveURL(/\/case-studies\/compliance-suite$/);
      await sheetClosed(sheet);
      await expect(page.locator("html")).toHaveAttribute("data-acc", "lilac");
    });
  });
}
