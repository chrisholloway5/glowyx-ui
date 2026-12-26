import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("back-link");

const list = "http://127.0.0.1:4320/items-fixture/back-link/list";
const back = (page: Page) => page.getByRole("link", { name: "Back to the list" });

/** A long list, which knows nothing of the link. */
test.beforeEach(({ page }) =>
  page.route(
    (url) => url.pathname.endsWith("/back-link/list"),
    (route) =>
      route.fulfill({
        contentType: "text/html",
        body: `<!doctype html><title>List</title><link rel="icon" href="data:,"><h1>List</h1><p style="height:3000px">Long</p><a href="Entry">Entry</a>`,
      }),
  ),
);
/** Whether this browser tells a page where people came from. */
const tells = (page: Page) => page.evaluate(() => "navigation" in window);

test("brings back the list with its filters, and where it was scrolled to", {
  tag: "@engines",
}, async ({ page }) => {
  // Opened once, so that its address is known. Then as somebody goes there who has filtered a list.
  await open(page, "Entry");
  const isTold = await tells(page);
  await page.goto(`${list}?country=pt&page=3`);
  await page.getByRole("link", { name: "Entry" }).click();
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await page.getByRole("link", { name: "Notes" }).click();
  await expect(page).toHaveURL(/#notes$/);
  await back(page).click();
  // Without the browser's help it is the right page, and that is all.
  await expect(page).toHaveURL(isTold ? `${list}?country=pt&page=3` : list);
  if (isTold) await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1000);
});

test("opens the list for people who came from elsewhere, and stays on the site", {
  tag: "@engines",
}, async ({ page }) => {
  await page.route("https://example.com/", (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Elsewhere</title>" }),
  );
  await page.goto("https://example.com/");
  await open(page, "Entry");
  await back(page).press("Enter");
  await expect(page).toHaveURL(list);
});

test("pressed twice, it goes no further than the list", async ({ page }) => {
  await open(page, "Icon");
  await page.goto(`${list}?page=1`);
  await page.goto(`${list}?page=2`);
  await open(page, "Entry");
  await back(page).evaluate((link: HTMLElement) => {
    link.click();
    link.click();
  });
  await expect(page).toHaveURL(`${list}?page=2`);
  await page.waitForLoadState();
  await expect(page).toHaveURL(`${list}?page=2`);
});

test("a click with Ctrl opens the list in a new tab", async ({ page, context }) => {
  await page.goto(`${list}?page=2`);
  await open(page, "Entry");
  const other = context.waitForEvent("page");
  await back(page).click({ modifiers: ["ControlOrMeta"] });
  await other;
  await expect(page).toHaveURL(/Entry$/);
});

test("the arrow alone has its words in a tooltip, and room for a finger", async ({ page }) => {
  const link = await open(page, "Icon");
  await link.hover();
  await expect(page.locator("[data-slot=tooltip-content]")).toHaveText("Back to the list");
  const box = await link.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(40);
});

test("long words of a button go on in a second line, and none is lost", async ({ page }) => {
  const link = await open(page, "Narrow");
  const size = await link.evaluate((el) => {
    const words = el.querySelector("[data-slot=back-link-text]") as HTMLElement;
    const { width, height } = el.getBoundingClientRect();
    return { width, height, lost: words.scrollWidth - words.clientWidth };
  });
  expect(size.lost).toBeLessThanOrEqual(0);
  expect(size.width).toBeLessThanOrEqual(200);
  expect(size.height).toBeGreaterThan(40);
});
