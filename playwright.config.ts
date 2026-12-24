import { defineConfig, devices } from "@playwright/test";

/**
 * Firefox asks the machine for its mouse, and a server has none. 6 is a fine pointer (2) that can
 * hover (4), which the other engines always say they have.
 */
const mouse = { "ui.primaryPointerCapabilities": 6, "ui.allPointerCapabilities": 6 };

/**
 * The effects, in every engine: a clean run in one says little about the others. At one device pixel
 * for each CSS pixel, which is what the tests read: at Safari's two, a picture takes WebKit four times as long.
 */
const effects = (engine: string, device: string) => ({
  name: `effects-${engine}`,
  testDir: "packages/ui/e2e/effects",
  use: { ...devices[device], deviceScaleFactor: 1, launchOptions: { firefoxUserPrefs: mouse } },
});

/**
 * docs: smoke tests against the static docs export in apps/docs/out (built with an empty base path).
 * package: the built package in an app without Tailwind (needs npm run build).
 * effects-…: the effects of the built package, as a server sends them (needs npm run build).
 */
export default defineConfig({
  // Every test opens its own page, so the tests of one file can run on several workers.
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: "http://127.0.0.1:4320", trace: "retain-on-failure" },
  projects: [
    { name: "docs", testDir: "apps/docs/e2e", use: { ...devices["Desktop Chrome"] } },
    {
      name: "package",
      testDir: "packages/ui/e2e",
      testIgnore: "**/e2e/effects/**",
      use: { ...devices["Desktop Chrome"] },
    },
    effects("chromium", "Desktop Chrome"),
    effects("firefox", "Desktop Firefox"),
    effects("webkit", "Desktop Safari"),
  ],
  webServer: {
    command: "node scripts/docs/serve-out.ts",
    port: 4320,
    reuseExistingServer: !process.env.CI,
  },
});
