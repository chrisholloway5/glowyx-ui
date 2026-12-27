import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-router-links");

const link = (page: Page, name: string) => page.getByRole("link", { name });
const shown = (page: Page) => page.getByRole("heading", { level: 1 });

/** Opens the app and leaves a mark in it, which a new load would take away. */
async function start(page: Page) {
  await page.route("**/elsewhere", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<!doctype html><title>Elsewhere</title><link rel="icon" href="data:,">',
    }),
  );
  await open(page, "App");
  await page.evaluate(() => {
    document.documentElement.dataset.same = "";
  });
}
const sameApp = (page: Page) => expect(page.locator("html[data-same]")).toHaveCount(1);

test("a plain link opens its page without a new load, by mouse, by key and with Back", {
  tag: "@engines",
}, async ({ page }) => {
  await start(page);
  await link(page, "About").click();
  await expect(shown(page)).toHaveText("/about");
  await expect(page).toHaveURL(/\/app\/about$/);
  await link(page, "Prices").focus();
  await page.keyboard.press("Enter");
  await expect(shown(page)).toHaveText("/prices?by=hour");
  await page.goBack();
  await expect(shown(page)).toHaveText("/about");
  await sameApp(page);
});

test("a link in a menu goes to the router too", async ({ page }) => {
  await start(page);
  await page.getByRole("button", { name: "Pages" }).click();
  await page.getByRole("menuitem", { name: "Harbour" }).click();
  await expect(shown(page)).toHaveText("/harbour");
  await sameApp(page);
});

test("a link out of the app is the browser's", { tag: "@engines" }, async ({ page }) => {
  await start(page);
  await link(page, "Elsewhere").click();
  await expect(page).toHaveTitle("Elsewhere");
});

test("Ctrl or Cmd still opens a new tab, and this one stays", async ({ page, browserName }) => {
  await start(page);
  await page
    .context()
    .route("**/app/about", (route) =>
      route.fulfill({ contentType: "text/html", body: "<!doctype html><title>New tab</title>" }),
    );
  const [tab] = await Promise.all([
    page.context().waitForEvent("page"),
    link(page, "About").click({ modifiers: ["ControlOrMeta"] }),
  ]);
  // Playwright's WebKit opens such a tab and never loads anything in it, whatever the page.
  if (browserName !== "webkit") await expect(tab).toHaveTitle("New tab");
  await expect(shown(page)).toHaveText("/");
});

test("a page is fetched when the pointer rests on its link", async ({ page }) => {
  await start(page);
  await link(page, "About").hover();
  await expect(page.getByText("Ready: /about")).toBeVisible();
  await link(page, "Prices").hover();
  await expect(page.getByText("Ready: /about /prices?by=hour")).toBeVisible();
});
