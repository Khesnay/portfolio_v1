import { defineConfig, devices } from "@playwright/test";

const PORT = 8788;

// Headless Chromium draws WebGL on the CPU, which makes the shader pages very slow.
// On a Mac the GPU is available, so use it. CI has none, so it gets more time and fewer workers.
const gpuArgs = process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu"] : [];

// The tests run against the real thing: the static export served by the Worker in wrangler dev.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: process.env.CI ? 180_000 : 60_000,
  workers: process.env.CI ? 2 : 3,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure", ...devices["Desktop Chrome"], launchOptions: { args: gpuArgs } },
  webServer: {
    command: `pnpm build && pnpm exec wrangler dev --port ${PORT} --local`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    // Cloudflare's public always-pass test site key, so the form's sending path can be tested.
    // The tests stub the Turnstile script and the endpoint; the local Worker has no secret and stays closed.
    env: { WRANGLER_HIDE_BANNER: "true", WRANGLER_SEND_METRICS: "false", NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA" },
  },
});
