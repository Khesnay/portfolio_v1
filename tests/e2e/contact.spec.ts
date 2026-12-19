import { expect, test, type Locator } from "@playwright/test";
import { stubTurnstile } from "./helpers";

const fits = async (panel: Locator) => {
  // wait for the height transition to settle, then compare
  await expect.poll(async () => panel.evaluate((el) => el.scrollHeight - el.clientHeight), { timeout: 5000 }).toBe(0);
};

const fill = async (form: Locator) => {
  await form.getByLabel("First name").fill("Ada");
  await form.getByLabel("Last name").fill("Lovelace");
  await form.getByLabel("Email", { exact: true }).fill("ada@example.com");
  await form.getByLabel("Your project or role, and timeline").fill("A small internal tool, by March.");
};

for (const [name, path, id] of [["home", "/", "contact-home"], ["contact page", "/contact", "contact-page"]] as const) {
  test.describe(`contact block on ${name}`, () => {
    test("shows the form with the privacy line, no consent box, and the panel never clips", async ({ page }) => {
      await page.goto(path);
      const block = page.locator(`#${id}`);
      await block.scrollIntoViewIfNeeded();
      const panel = block.locator("[data-panel]");
      await expect(block.locator("form")).toBeVisible();
      await expect(block.locator(".l p")).toHaveText("Tell me about the project or the role, and your timeline. I reply by email within three working days, with a clear next step.");
      await expect(block.getByLabel("Email", { exact: true })).toHaveAttribute("placeholder", "name@firm.com");
      await expect(block.getByLabel("Email", { exact: true })).toHaveAttribute("autocomplete", "email");
      await expect(block.getByLabel("Your project or role, and timeline")).toHaveAttribute("placeholder", "A few lines on the project or role, and the timeline.");
      // no helper text under Email, no consent checkbox, no switch between a message and a call
      await expect(block.locator('input[type="checkbox"], .hint, .emh, .note, .ctas, iframe')).toHaveCount(0);
      // under the inputs, left of Send
      const consent = block.locator("form .end .consent");
      await expect(consent).toHaveText("Your details are used only to reply. See the privacy notice.");
      await expect(consent.getByRole("link", { name: "privacy notice" })).toHaveAttribute("href", "/privacy");
      const [c, send] = [await consent.boundingBox(), await block.getByRole("button", { name: "Send" }).boundingBox()];
      if (page.viewportSize()!.width > 700) expect(c!.x + c!.width).toBeLessThanOrEqual(send!.x);
      await fits(panel);
      // the gap between the two columns of inputs is 24 px
      await expect(block.locator(".form")).toHaveCSS("column-gap", "24px");
      await consent.getByRole("link").click();
      await expect(page).toHaveURL(/\/privacy$/);
      await expect(page.locator("h1")).toHaveText("Privacy");
    });
  });
}

test.describe("panel height", () => {
  for (const width of [1440, 1024, 768, 390]) {
    test(`includes its padding and recalculates on resize at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/contact");
      const panel = page.locator("#contact-page [data-panel]");
      await fits(panel);
      const expected = await panel.evaluate((el) => {
        const cs = getComputedStyle(el), form = el.querySelector("form")!;
        return Math.ceil(form.getBoundingClientRect().height + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom));
      });
      expect(await panel.evaluate((el) => el.clientHeight)).toBe(expected);
      await page.setViewportSize({ width: width === 390 ? 430 : width - 60, height: 900 });
      await fits(panel);
    });
  }
});

test.describe("message form", () => {
  test("shows the invalid state without calling the server", async ({ page }) => {
    let called = false;
    await page.route("**/api/message", (r) => { called = true; return r.abort(); });
    await page.goto("/contact");
    const form = page.locator("#contact-page form");
    await form.getByRole("button", { name: "Send" }).click();
    await expect(form.getByRole("status")).toHaveText("Add your name, a valid email and a message.");
    expect(called).toBe(false);
  });

  test("shows sending, then sent, and posts the fields with the Turnstile token", async ({ page }) => {
    await stubTurnstile(page);
    let body: Record<string, unknown> = {};
    await page.route("**/api/message", async (r) => {
      body = r.request().postDataJSON();
      await new Promise((res) => setTimeout(res, 300));
      await r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' });
    });
    await page.goto("/contact");
    const form = page.locator("#contact-page form");
    await fill(form);
    await form.getByRole("button", { name: "Send" }).click();
    const status = form.getByRole("status");
    await expect(status).toHaveAttribute("data-state", "sending");
    await expect(form.getByRole("button", { name: "Send" })).toBeDisabled();
    await expect(status).toHaveText("Thanks. I reply by email within three working days.");
    expect(body).toEqual({ firstName: "Ada", lastName: "Lovelace", email: "ada@example.com", company: "", message: "A small internal tool, by March.", turnstileToken: "test-token" });
    await expect(form.getByLabel("First name")).toHaveValue("");
  });

  test("shows the error state when the server is not set up, and keeps what was typed", async ({ page }) => {
    await stubTurnstile(page);
    await page.route("**/api/message", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"ok":false,"error":"not_configured"}' }));
    await page.goto("/contact");
    const form = page.locator("#contact-page form");
    await fill(form);
    await form.getByRole("button", { name: "Send" }).click();
    await expect(form.getByRole("status")).toHaveAttribute("data-state", "error");
    await expect(form.getByRole("status")).not.toHaveText(/Thanks/);
    await expect(form.getByLabel("First name")).toHaveValue("Ada");
  });

  test("works in French, with the French messages", async ({ page }) => {
    await page.goto("/fr/contact");
    const form = page.locator("#contact-page form");
    await form.getByRole("button", { name: "Envoyer" }).click();
    await expect(form.getByRole("status")).toHaveText("Indiquez votre nom, un e-mail valide et un message.");
    await expect(form.locator(".consent a")).toHaveAttribute("href", "/fr/privacy");
  });

  test("the real endpoint refuses a post when it is not configured", async ({ request, baseURL }) => {
    const res = await request.post("/api/message", { headers: { origin: baseURL! }, data: { turnstileToken: "x" } });
    expect([403, 503]).toContain(res.status());
    expect((await res.json()).ok).toBe(false);
  });
});

test.describe("FAQ", () => {
  for (const width of [1440, 768, 390]) {
    test(`keeps one height whichever question is open at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/contact");
      const faq = page.locator(".faq");
      const buttons = faq.locator(".q button");
      await expect(buttons).toHaveCount(5);
      await expect(buttons.first()).toHaveAttribute("aria-expanded", "true");
      await page.waitForTimeout(700);
      const h = (await faq.boundingBox())!.height;
      for (let i = 1; i < 5; i++) {
        await buttons.nth(i).click();
        await expect(buttons.nth(i)).toHaveAttribute("aria-expanded", "true");
        await expect(faq.locator('.q button[aria-expanded="true"]')).toHaveCount(1);
        await page.waitForTimeout(700);
        expect(Math.abs((await faq.boundingBox())!.height - h)).toBeLessThan(1);
      }
    });
  }

  test("comes before the contact block, with the five questions verbatim", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.locator(".faq .q button span")).toHaveText([
      "What happens after I send a message?",
      "What should I put in the message?",
      "Can we talk on a call?",
      "Do you need access to our production systems?",
      "Do you give compliance or legal advice?",
    ]);
    const faq = await page.locator(".faq").boundingBox(), contact = await page.locator("#contact-page").boundingBox();
    expect(faq!.y).toBeLessThan(contact!.y);
  });
});
