import { defineConfig, devices } from "@playwright/test";

/** Smoke tests against the static docs export in apps/docs/out (built with an empty base path). */
export default defineConfig({
  testDir: "apps/docs/e2e",
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: "http://localhost:4320", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "node scripts/docs/serve-out.ts",
    port: 4320,
    reuseExistingServer: !process.env.CI,
  },
});
