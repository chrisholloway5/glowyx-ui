import { defineConfig, devices } from "@playwright/test";
import { onlyPieces, specsOf } from "./scripts/items/only.ts";

const chromium = devices["Desktop Chrome"];

/**
 * Firefox asks the machine for its mouse, and a server has none. 6 is a fine pointer (2) that can
 * hover (4), which the other engines always say they have.
 */
const mouse = { "ui.primaryPointerCapabilities": 6, "ui.allPointerCapabilities": 6 };

/** One device pixel for each CSS pixel: at Safari's two, a picture takes WebKit four times as long. */
const engine = (device: string) => ({
  ...devices[device],
  deviceScaleFactor: 1,
  launchOptions: { firefoxUserPrefs: mouse },
});

/** Only the docs' tests open an address, so a run of other projects needs no server and no port. */
const asked = process.argv.flatMap((arg, at) => {
  if (arg.startsWith("--project=")) return [arg.slice("--project=".length)];
  return arg === "--project" ? [process.argv[at + 1] ?? ""] : [];
});
const opensDocs = asked.length === 0 || asked.some((name) => name === "docs" || name.includes("*"));

const only = onlyPieces();
/** What each one proves by itself: all of it, or the files of those that ONLY_PIECES names. */
const own = (folder: "items" | "templates") => ({
  testDir: `packages/ui/e2e/${folder}`,
  ...(only && { testMatch: specsOf(only, folder).map((name) => `**/e2e/${folder}/${name}`) }),
});

/** These show the pieces' app, which is built once for each run. */
const withApp = { dependencies: ["pieces-app"] };

/**
 * docs: the static docs export in apps/docs/out (built with an empty base path).
 * package: the built package in an app without Tailwind (needs npm run build).
 * pieces: the checks that hold for every piece, on every example, block and table of variants (needs
 * npm run build).
 * items: what a piece proves by itself, in e2e/items/<id>.spec.ts (needs npm run build). The tests
 * tagged @engines run in Firefox and WebKit as well. With REST_OF_ENGINES=1 those two take all the others
 * instead (.github/workflows/every-engine.yml). With REACT_18=1 the pages of package, pieces and items are
 * built with React 18 in place of the newest (packages/ui/e2e/react.ts).
 * templates: the whole templates, each page of each as a site (needs npm run build, and then
 * node scripts/templates/build.ts).
 * ONLY_PIECES="button dialog" leaves `pieces` and `items` with those two, and a template's id leaves
 * `templates` with that one (scripts/items/only.ts).
 */
export default defineConfig({
  // Every test opens its own page, so the tests of one file can run on several workers.
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // At home other work may share the machine, and a test then takes several times as long.
  timeout: process.env.CI ? 60_000 : 120_000,
  expect: { timeout: process.env.CI ? 5_000 : 20_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: "http://127.0.0.1:4320", trace: "retain-on-failure" },
  projects: [
    { name: "docs", testDir: "apps/docs/e2e", use: chromium },
    {
      name: "package",
      testDir: "packages/ui/e2e",
      testIgnore: ["**/e2e/pieces/**", "**/e2e/items/**", "**/e2e/templates/**"],
      use: chromium,
    },
    { name: "pieces-app", testDir: "packages/ui/e2e/pieces", testMatch: "app.setup.ts" },
    {
      name: "pieces",
      testDir: "packages/ui/e2e/pieces",
      ...withApp,
      use: engine("Desktop Chrome"),
    },
    { name: "templates-app", testDir: "packages/ui/e2e/templates", testMatch: "app.setup.ts" },
    {
      name: "templates",
      ...own("templates"),
      dependencies: ["templates-app"],
      use: engine("Desktop Chrome"),
    },
    { name: "items", ...own("items"), ...withApp, use: engine("Desktop Chrome") },
    ...(["firefox", "webkit"] as const).map((name) => ({
      name: `items-${name}`,
      ...own("items"),
      ...(process.env.REST_OF_ENGINES ? { grepInvert: /@engines/ } : { grep: /@engines/ }),
      ...withApp,
      use: engine(name === "firefox" ? "Desktop Firefox" : "Desktop Safari"),
    })),
  ],
  ...(opensDocs && {
    webServer: {
      command: "node scripts/docs/serve-out.ts",
      port: 4320,
      reuseExistingServer: !process.env.CI,
    },
  }),
});
