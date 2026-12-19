import { expect, test } from "@playwright/test";

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });

  test("turns off reveals, transitions, dots and the hero animation", async ({ page }) => {
    await page.goto("/case-studies/travel-rule");
    // everything is visible at once, including content far below the fold
    const hidden = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".w, .rv")].filter((el) => getComputedStyle(el).opacity !== "1").length);
    expect(hidden).toBe(0);
    const moving = await page.evaluate(
      () => [...document.querySelectorAll<HTMLElement>("*")].filter((el) => { const cs = getComputedStyle(el); return cs.animationName !== "none" || parseFloat(cs.transitionDuration) > 0; }).length,
    );
    expect(moving).toBe(0);
    // the dots are in the illustrations, as in the prototype, but stay invisible and never move
    // (the travelling dots carry an inline opacity; the Travel Rule diagram also draws a dot of its own, of the same size, where a label's line joins an arrow)
    const dots = page.locator(".art svg circle[r='2.6'][style]");
    expect(await dots.count()).toBeGreaterThan(0);
    expect(await dots.evaluateAll((cs) => cs.filter((c) => (c as SVGCircleElement).style.opacity !== "0" || c.hasAttribute("cx")).length)).toBe(0);

    await page.goto("/");
    await expect(page.locator(".hero-card .play")).toHaveText("Play");
    await expect(page.locator(".hero-card .play")).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("motion on", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("headings reveal word by word and the hero can be paused", async ({ page }) => {
    await page.goto("/");
    const h1 = page.locator("h1");
    await expect(h1).toHaveClass(/in/);
    await expect(h1.locator(".w")).toHaveCount(8);
    await expect(h1).toHaveText("From the screen to the system behind it");
    const play = page.locator(".hero-card .play");
    await expect(play).toHaveText("Pause");
    await play.click();
    await expect(play).toHaveText("Play");
    await expect(play).toHaveAttribute("aria-pressed", "true");
  });

  test("blocks below the fold stay hidden until scrolled into view", async ({ page }) => {
    await page.goto("/");
    const card = page.locator(".card").first();
    await expect(card).not.toHaveClass(/in/);
    await card.scrollIntoViewIfNeeded();
    await expect(card).toHaveClass(/in/);
  });

  test("buttons change only their border on hover", async ({ page }) => {
    await page.goto("/");
    const btn = page.locator(".hero-panel .btn.primary");
    const bg = await btn.evaluate((el) => getComputedStyle(el).backgroundColor);
    await btn.hover();
    await expect(btn).toHaveCSS("border-color", "rgb(217, 242, 127)");
    expect(await btn.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(bg);
  });

  test("the page falls back to a flat background without WebGL", async ({ page }) => {
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        return /webgl/.test(type) ? null : (get as (...a: unknown[]) => unknown).call(this, type, ...rest);
      } as typeof get;
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await expect(page.locator("#bg")).toHaveCSS("background-color", "rgb(15, 17, 8)");
    await expect(page.locator("h1")).toBeVisible();
    expect(errors).toEqual([]);
  });
});
