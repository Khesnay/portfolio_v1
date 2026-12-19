import { expect, test, type Page } from "@playwright/test";
import { SLOT_DAYS, WIDTHS, noWebGL, stubSlots, stubTurnstile } from "./helpers";

// The visitor is in Barcelona's time zone here, so the times read as the calendar's own.
test.use({ timezoneId: "Europe/Madrid" });

const host = (page: Page) => page.locator("#book [data-book]");
/** The panel's height follows its content, with its padding, once the easing has ended. */
const fits = async (page: Page) =>
  expect.poll(() => host(page).evaluate((el) => { const cs = getComputedStyle(el), v = el.firstElementChild!; return el.getBoundingClientRect().height - Math.ceil(v.getBoundingClientRect().height + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)); }), { timeout: 15_000 }).toBe(0);

async function open(page: Page, path = "/contact") {
  await page.goto(path);
  await page.locator("#book").scrollIntoViewIfNeeded();
  await expect(host(page).locator(".bk-day").first()).toBeVisible();
}

test.describe("Book a call", () => {
  test("sits 24 px below the contact form, with the halftone background and the frosted panel", async ({ page }) => {
    await stubSlots(page);
    await open(page);
    const book = page.locator("#book");
    await expect(book.locator("h2")).toHaveText("Book a call.");
    await expect(book.locator("canvas.ht")).toHaveAttribute("aria-hidden", "true");
    await expect(book.locator(".glass").first()).toBeVisible();
    await expect(book.locator(".book-meta dt")).toHaveText(["Length", "Where", "When"]);
    await expect(book.locator(".book-meta dd")).toHaveText(["30 minutes", "Video call, link in the invite", "Weekdays, 9:00 to 17:00, Barcelona time"]);
    // 24 px under the section that holds the contact form (the parity test compares the exact positions with the prototype)
    await expect(book).toHaveCSS("padding-top", "24px");
    const [form, card] = [await page.locator("#contact-page").boundingBox(), await book.locator(".book-card").boundingBox()];
    expect(card!.y).toBeGreaterThan(form!.y + form!.height);
    expect(await page.evaluate(() => { const s = document.querySelector("#contact-page")!.closest("section")!, b = document.querySelector("#book")!; return s.nextElementSibling === b ? Math.round(b.querySelector(".book-card")!.getBoundingClientRect().top - s.getBoundingClientRect().bottom) : -1; })).toBe(24);
  });

  test("shows the loading state, then the five days with the first free day chosen and a full day switched off", async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>((r) => (release = r));
    await page.route("**/api/slots", async (route) => { await held; await route.fulfill({ json: { ok: true, days: SLOT_DAYS } }); });
    await page.goto("/contact");
    await expect(host(page).locator(".bk-none")).toHaveText("Loading times.");
    await expect(host(page)).toHaveAttribute("aria-live", "polite");
    release();
    const days = host(page).locator(".bk-day");
    await expect(days).toHaveCount(5);
    await expect(days).toHaveText(["Mon21 Dec", "Tue22 Dec", "Wed23 Dec", "Thu24 Dec", "Fri25 Dec"]);
    await expect(days.first()).toHaveAttribute("aria-pressed", "true");
    await expect(days.nth(3)).toBeDisabled();
    await expect(host(page).locator(".bk-label").last()).toHaveText("Choose a time in your time zone, Europe/Madrid");
    // the times Cal.com offers, in the visitor's time zone and the page's language (en-GB: 24-hour clock)
    await expect(host(page).locator(".bk-time")).toHaveText(["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "14:00", "14:30", "15:00", "15:30"]);
    await fits(page);
  });

  test("choosing another day swaps only the list of times: the panel is not drawn again", async ({ page }) => {
    await stubSlots(page);
    await open(page);
    const mark = () => page.evaluate(() => { for (const sel of ["#book", "#book [data-book]", ".bk", ".bk-days", ".bk-times", ".bk-day:nth-child(2)"]) (document.querySelector(sel) as unknown as { __same: boolean }).__same = true; });
    const kept = () => page.evaluate(() => ["#book", "#book [data-book]", ".bk", ".bk-days", ".bk-times", ".bk-day:nth-child(2)"].filter((sel) => !(document.querySelector(sel) as unknown as { __same?: boolean }).__same));
    await mark();
    const second = host(page).locator(".bk-day").nth(1);
    await second.click();
    await expect(second).toHaveAttribute("aria-pressed", "true");
    await expect(host(page).locator(".bk-day[aria-pressed=true]")).toHaveCount(1);
    await expect(host(page).locator(".bk-time").first()).toHaveText("10:00");
    expect(await kept()).toEqual([]);
    // the entrance animation belongs to a new panel; a swapped list must not replay it
    expect(await page.evaluate(() => document.querySelector(".bk")!.getAnimations().filter((a) => a.playState === "running").length)).toBe(0);
  });

  test("says when a day has no times left", async ({ page }) => {
    await stubSlots(page, SLOT_DAYS.map((d) => ({ ...d, slots: [] })));
    await page.goto("/contact");
    await expect(host(page).locator(".bk-times .bk-none")).toHaveText("No free times left on this day.");
    await expect(host(page).locator(".bk-day:disabled")).toHaveCount(5);
  });

  for (const width of WIDTHS) {
    test(`the panel's height eases between the three steps at ${width}px`, async ({ page }) => {
      // The easing is a CSS transition, which needs the browser to draw frames. Without a GPU (as on CI) the WebGL
      // background takes them all and the panel's height does not move for seconds; it is not under test here.
      await noWebGL(page);
      await page.setViewportSize({ width, height: 900 });
      await stubSlots(page);
      await stubTurnstile(page);
      await page.route("**/api/book", (route) => route.fulfill({ status: 201, json: { ok: true } }));
      await open(page);
      expect(await host(page).evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration))).toBeGreaterThan(0);
      expect(await host(page).evaluate((el) => getComputedStyle(el).transitionProperty)).toContain("height");
      await fits(page);
      const h1 = (await host(page).boundingBox())!.height;
      await host(page).locator(".bk-time").nth(2).click();
      await expect(host(page).locator("form")).toBeVisible();
      await fits(page);
      const h2 = (await host(page).boundingBox())!.height;
      expect(h2).not.toBe(h1);
      await host(page).getByLabel("Name").fill("Ada Lovelace");
      await host(page).getByLabel("Email").fill("ada@example.com");
      await host(page).getByRole("button", { name: "Book the call" }).click();
      await expect(host(page).locator(".bk-done")).toBeVisible();
      await fits(page);
      // nothing sticks out of the page at any step
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });
  }

  test("the details step: back keeps the day, and an incomplete form is not sent", async ({ page }) => {
    let called = false;
    await stubSlots(page);
    await page.route("**/api/book", (route) => { called = true; return route.abort(); });
    await open(page);
    await host(page).locator(".bk-day").nth(2).click();
    await host(page).locator(".bk-time").nth(3).click();
    await expect(host(page).locator(".bk-when b")).toHaveText("Wednesday 23 December, 10:30");
    await expect(host(page).locator(".bk-when span")).toHaveText("30 minutes, Europe/Madrid");
    await expect(host(page).getByLabel("Name")).toBeFocused();
    await expect(host(page).locator(".consent")).toHaveText("Your details are used only to arrange the call. See the privacy notice.");
    await expect(host(page).locator(".consent a")).toHaveAttribute("href", "/privacy");
    await host(page).getByLabel("Email").fill("not-an-email");
    await host(page).getByRole("button", { name: "Book the call" }).click();
    await expect(host(page).getByRole("status")).toHaveText("Add your name and a valid email.");
    expect(called).toBe(false);
    await host(page).getByRole("button", { name: "Change time" }).click();
    await expect(host(page).locator(".bk-day").nth(2)).toHaveAttribute("aria-pressed", "true");
    await expect(host(page).locator(".bk-day").nth(2)).toBeFocused();
  });

  test("books: sending, then booked, with the chosen time, the visitor's time zone and the page's language", async ({ page }) => {
    await stubSlots(page);
    await stubTurnstile(page);
    let body: Record<string, unknown> = {};
    // the answer is held back until the sending state has been seen
    let answer = () => {};
    const seen = new Promise<void>((r) => (answer = r));
    await page.route("**/api/book", async (route) => {
      body = route.request().postDataJSON();
      await seen;
      await route.fulfill({ status: 201, json: { ok: true } });
    });
    await open(page);
    await host(page).locator(".bk-time").nth(2).click();
    await host(page).getByLabel("Name").fill("Ada Lovelace");
    await host(page).getByLabel("Email").fill("ada@example.com");
    await host(page).getByLabel("What would you like to cover? (optional)").fill("A custody integration.");
    const submit = host(page).getByRole("button", { name: "Book the call" });
    await submit.click();
    await expect(host(page).getByRole("status")).toHaveText("Booking.");
    await expect(submit).toBeDisabled();
    await expect(host(page).locator(".bk-done")).toHaveCount(0);
    answer();
    const done = host(page).locator(".bk-done");
    await expect(done.locator(".bk-label")).toHaveText("Booked");
    await expect(done.locator("h3")).toHaveText("Monday 21 December, 10:00");
    await expect(done).toContainText("A calendar invite with the video link is on its way to ada@example.com.");
    await expect(page.locator("body")).not.toContainText("Prototype");
    await expect(done.locator(".bk-proto")).toHaveCount(0);
    expect(body).toEqual({ name: "Ada Lovelace", email: "ada@example.com", topic: "A custody integration.", start: SLOT_DAYS[0]!.slots[2], timeZone: "Europe/Madrid", language: "en", turnstileToken: "test-token" });
    // "Book another time" asks for the times again
    const again = page.waitForRequest("**/api/slots");
    await done.getByRole("button", { name: "Book another time" }).click();
    await again;
    await expect(host(page).locator(".bk-day").first()).toBeVisible();
  });

  test("a time taken in the meantime is said so, and removed from the list", async ({ page }) => {
    await stubSlots(page);
    await stubTurnstile(page);
    await page.route("**/api/book", (route) => route.fulfill({ status: 409, json: { ok: false, error: "slot_unavailable" } }));
    await open(page);
    await host(page).locator(".bk-time").first().click();
    await host(page).getByLabel("Name").fill("Ada Lovelace");
    await host(page).getByLabel("Email").fill("ada@example.com");
    await host(page).getByRole("button", { name: "Book the call" }).click();
    await expect(host(page).getByRole("status")).toHaveText("That time has just been taken. Choose another.");
    await expect(host(page).locator(".bk-done")).toHaveCount(0);
    await host(page).getByRole("button", { name: "Change time" }).click();
    await expect(host(page).locator(".bk-time").first()).toHaveText("09:30");
  });

  test("a failed booking is never shown as booked, and keeps what was typed", async ({ page }) => {
    await stubSlots(page);
    await stubTurnstile(page);
    await page.route("**/api/book", (route) => route.fulfill({ status: 503, json: { ok: false, error: "not_configured" } }));
    await open(page);
    await host(page).locator(".bk-time").first().click();
    await host(page).getByLabel("Name").fill("Ada Lovelace");
    await host(page).getByLabel("Email").fill("ada@example.com");
    await host(page).getByRole("button", { name: "Book the call" }).click();
    await expect(host(page).getByRole("status")).toHaveText("The call was not booked. Try again, or use the message form above.");
    await expect(host(page).locator(".bk-done")).toHaveCount(0);
    await expect(host(page).getByLabel("Name")).toHaveValue("Ada Lovelace");
    await expect(host(page).getByRole("button", { name: "Book the call" })).toBeEnabled();
  });

  test("without the key the Worker answers 503, and the section shows the error state with a pointer to the message form", async ({ page, request, baseURL }) => {
    // no stub: this is the local Worker, which has no CAL_API_KEY
    const slots = await request.get("/api/slots");
    expect(slots.status()).toBe(503);
    expect(await slots.json()).toEqual({ ok: false, error: "not_configured" });
    const book = await request.post("/api/book", { headers: { origin: baseURL! }, data: { name: "Ada", email: "ada@example.com", start: SLOT_DAYS[0]!.slots[0], timeZone: "Europe/Madrid", language: "en", turnstileToken: "x" } });
    expect(book.status()).toBe(503);
    expect(await book.json()).toEqual({ ok: false, error: "not_configured" });

    await page.goto("/contact");
    await expect(host(page).locator(".bk-none")).toHaveText("Times cannot be shown right now. Use the message form above.");
    await expect(host(page).locator(".bk-day, .bk-time, form")).toHaveCount(0);
    await fits(page);
  });

  for (const [lang, locale, texts] of [
    ["fr", "fr-FR", { h2: "Réserver un appel.", days: ["lun21 déc", "mar22 déc", "mer23 déc", "jeu24 déc", "ven25 déc"], when: "lundi 21 décembre, 10:00", submit: "Réserver l'appel", booked: "Réservé" }],
    ["es", "es-ES", { h2: "Reserve una llamada.", days: ["lun21 dic", "mar22 dic", "mié23 dic", "jue24 dic", "vie25 dic"], when: "lunes, 21 de diciembre, 10:00", submit: "Reservar la llamada", booked: "Reservado" }],
  ] as const) {
    test(`in ${lang} the dates and times are written the ${locale} way, and the booking is made in that language`, async ({ page }) => {
      await stubSlots(page);
      await stubTurnstile(page);
      let body: Record<string, unknown> = {};
      await page.route("**/api/book", (route) => { body = route.request().postDataJSON(); return route.fulfill({ status: 201, json: { ok: true } }); });
      await open(page, `/${lang}/contact`);
      await expect(page.locator("#book h2")).toHaveText(texts.h2);
      await expect(host(page).locator(".bk-day")).toHaveText([...texts.days]);
      await host(page).locator(".bk-time").nth(2).click();
      await expect(host(page).locator(".bk-when b")).toHaveText(texts.when);
      await expect(host(page).locator(".consent a")).toHaveAttribute("href", `/${lang}/privacy`);
      await host(page).locator("input[name=name]").fill("Ada Lovelace");
      await host(page).locator("input[name=email]").fill("ada@example.com");
      await host(page).getByRole("button", { name: texts.submit }).click();
      await expect(host(page).locator(".bk-done .bk-label")).toHaveText(texts.booked);
      await expect(host(page).locator(".bk-done h3")).toHaveText(texts.when);
      expect(body.language).toBe(lang);
    });
  }

  test("a visitor elsewhere sees the times in their own time zone", async ({ browser }) => {
    const ctx = await browser.newContext({ timezoneId: "America/New_York" });
    const page = await ctx.newPage();
    await stubSlots(page);
    await open(page);
    await expect(host(page).locator(".bk-label").last()).toHaveText("Choose a time in your time zone, America/New York");
    await expect(host(page).locator(".bk-time").first()).toHaveText("03:00");
    await ctx.close();
  });

  test("Cal.com never appears: no embed, no script, no request, no mention outside the privacy notice", async ({ page }) => {
    const outside: string[] = [];
    page.on("request", (r) => { if (/cal\.com|cal\.eu/i.test(r.url())) outside.push(r.url()); });
    await stubSlots(page);
    await stubTurnstile(page);
    await page.route("**/api/book", (route) => route.fulfill({ status: 201, json: { ok: true } }));
    for (const path of ["/", "/contact", "/fr/contact", "/es/contact"]) {
      await page.goto(path);
      await page.waitForTimeout(400);
      expect(await page.locator('script[src*="cal."], iframe, link[href*="cal.com"]').count(), path).toBe(0);
      expect((await page.content()).match(/cal\.com/gi) ?? [], path).toEqual([]);
    }
    await page.goto("/contact");
    await host(page).locator(".bk-time").first().click();
    await host(page).getByLabel("Name").fill("Ada Lovelace");
    await host(page).getByLabel("Email").fill("ada@example.com");
    await host(page).getByRole("button", { name: "Book the call" }).click();
    await expect(host(page).locator(".bk-done")).toBeVisible();
    expect((await page.content()).match(/cal\.com/gi) ?? []).toEqual([]);
    expect(outside).toEqual([]);
  });
});
