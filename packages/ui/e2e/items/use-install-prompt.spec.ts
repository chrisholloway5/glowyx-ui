import { type BrowserContext, chromium, expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-install-prompt");

/** A square of one colour is picture enough. */
const icon = (size: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="100%" height="100%" fill="#25f"/></svg>`;

const manifest = {
  name: "Northfield Library",
  short_name: "Library",
  start_url: "/",
  display: "standalone",
  icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
};

/** Whether the browser's own bar was held back, for each offer. */
const held = (page: Page) =>
  page.evaluate(() => (window as unknown as { held: boolean[] }).held.join());

test.skip(({ browserName }) => browserName !== "chromium", "only Chromium offers it");

let context: BrowserContext;
let page: Page;

// Only the whole Chromium offers to install an app, and not in a private window, as tests have them.
test.beforeEach(async ({ browserName: _ }, { outputDir }) => {
  context = await chromium.launchPersistentContext(`${outputDir}/profile`, {
    channel: "chromium",
    args: ["--bypass-app-banner-engagement-checks"],
  });
  page = context.pages()[0] ?? (await context.newPage());
  await page.route("**/app.json", (route) => route.fulfill({ json: manifest }));
  await page.route("**/icon.svg", (route) =>
    route.fulfill({ contentType: "image/svg+xml", body: icon(512) }),
  );
  await page.addInitScript(() => {
    const held: boolean[] = [];
    Object.assign(window, { held });
    window.addEventListener("beforeinstallprompt", (event) =>
      setTimeout(() => held.push(event.defaultPrevented)),
    );
    // The browser looks for it once the page has loaded.
    window.addEventListener("DOMContentLoaded", () => {
      const link = document.createElement("link");
      link.rel = "manifest";
      link.href = "/app.json";
      document.head.append(link);
    });
  });
});
test.afterEach(() => context.close());

test("offers it, asks in a press, and holds the browser's own bar back", async () => {
  await open(page, "Page");
  await expect(page.getByRole("button")).toHaveText("ready");
  expect(await held(page)).toBe("true");
  await page.getByRole("button").click();
  await expect(page.getByRole("button")).toHaveText("asking");
});

test("leaves the bar alone while nothing uses the hook, and can still ask later", async () => {
  await open(page, "Later");
  await expect.poll(() => held(page)).toBe("false");
  await page.getByRole("button", { name: "Show it" }).click();
  await expect(page.getByRole("button")).toHaveText("ready");
  await page.getByRole("button").click();
  await expect(page.getByRole("button")).toHaveText("asking");
});
