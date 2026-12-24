import { defineConfig, devices } from "@playwright/test";

const chromium = devices["Desktop Chrome"];

/** One device pixel for each CSS pixel: at Safari's two, a picture takes WebKit four times as long. */
const engine = (device: string) => ({ ...devices[device], deviceScaleFactor: 1 });

/**
 * docs: the static docs export in apps/docs/out (built with an empty base path).
 * package: the built package in an app without Tailwind (needs npm run build).
 * pieces: the checks that hold for every piece, on every example, block and table of variants (needs
 * npm run build).
 * items: what a piece proves by itself, in e2e/items/<id>.spec.ts (needs npm run build). The tests
 * tagged @engines run in Firefox and WebKit as well.
 */
export default defineConfig({
  // Every test opens its own page, so the tests of one file can run on several workers.
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: "http://127.0.0.1:4320", trace: "retain-on-failure" },
  projects: [
    { name: "docs", testDir: "apps/docs/e2e", use: chromium },
    {
      name: "package",
      testDir: "packages/ui/e2e",
      testIgnore: ["**/e2e/pieces/**", "**/e2e/items/**", "**/e2e/effects/**"],
      use: chromium,
    },
    // Builds the app that shows the pieces, once for each run.
    { name: "pieces-app", testDir: "packages/ui/e2e/pieces", testMatch: "app.setup.ts" },
    {
      name: "pieces",
      testDir: "packages/ui/e2e/pieces",
      dependencies: ["pieces-app"],
      use: engine("Desktop Chrome"),
    },
  ],
  webServer: {
    command: "node scripts/docs/serve-out.ts",
    port: 4320,
    reuseExistingServer: !process.env.CI,
  },
});
