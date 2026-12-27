import { expect, type Page, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-back-to-close");

const panel = (page: Page) => page.getByRole("region", { name: "Filters" });
const dialog = (page: Page) => page.getByRole("dialog", { name: "Colours" });
const press = (page: Page, name: string) => page.getByRole("button", { name }).click();
/** Of our own entries, as the page sees it. */
const depth = (page: Page) => page.evaluate(() => history.state?.glowyxLayers?.length ?? 0);

test("each Back closes one layer, and the next leaves the page @engines", async ({ page }) => {
  await page.goto("about:blank");
  await open(page, "Layers");
  const address = page.url();
  await press(page, "Panel");
  await press(page, "Colours");
  await expect(dialog(page)).toBeVisible();
  await page.goBack();
  await expect(dialog(page)).toBeHidden();
  await expect(panel(page)).toBeVisible();
  await page.goBack();
  await expect(panel(page)).toBeHidden();
  expect(page.url()).toBe(address);
  await page.goBack();
  expect(page.url()).toBe("about:blank");
});

test("closed in another way, the page stays where it is scrolled to @engines", async ({ page }) => {
  await open(page, "Layers");
  await press(page, "Panel");
  await page.evaluate(() => scrollTo(0, 900));
  await press(page, "Colours");
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toBeHidden();
  await expect.poll(() => depth(page)).toBe(1);
  await press(page, "Panel");
  await expect.poll(() => depth(page)).toBe(0);
  // As long as the browser has to scroll, if it were to.
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => [scrollY, history.scrollRestoration])).toEqual([900, "auto"]);
});

test("a link to a place leaves it open, and Back leads to it again @engines", async ({ page }) => {
  await open(page, "Layers");
  await press(page, "Panel");
  await page.getByRole("link", { name: "To the end" }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(2000);
  await expect(panel(page)).toBeVisible();
  await page.goBack();
  await expect(panel(page)).toBeVisible();
  await page.goBack();
  await expect(panel(page)).toBeHidden();
});

test("a reload while it is open leaves no entry behind @engines", async ({ page }) => {
  await open(page, "Layers");
  await press(page, "Panel");
  expect(await depth(page)).toBe(1);
  await page.reload();
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await expect.poll(() => depth(page)).toBe(0);
  await expect(panel(page)).toBeHidden();
  // The page is to find its place again when somebody comes back to it from elsewhere.
  await expect.poll(() => page.evaluate(() => history.scrollRestoration)).toBe("auto");
});

test("filters that were chosen while it was open stay @engines", async ({ page }) => {
  await open(page, "Filters");
  await press(page, "Filters");
  await press(page, "Moss");
  await expect.poll(() => new URL(page.url()).search).toBe("?colour=moss");
  await press(page, "Filters");
  await expect.poll(() => depth(page)).toBe(0);
  await expect(page.getByRole("status")).toHaveText("moss");
  expect(new URL(page.url()).search).toBe("?colour=moss");
  await page.goBack();
  await expect(page.getByRole("status")).toHaveText("all");
});

test("Back closes what is open again after a reload @engines", async ({ page }) => {
  await open(page, "Filters");
  await press(page, "Filters");
  const length = await page.evaluate(() => history.length);
  await page.reload();
  await expect(page.getByRole("region", { name: "Filters" })).toBeVisible();
  expect(await page.evaluate(() => history.length)).toBe(length);
  await page.goBack();
  await expect(page.getByRole("region", { name: "Filters" })).toBeHidden();
});

test("Forward leads past the entry that a link left @engines", async ({ page }) => {
  await open(page, "Pages");
  const title = page.getByRole("heading");
  await press(page, "Menu");
  await page.getByRole("link", { name: "Basket", exact: true }).click();
  await expect(title).toHaveText("basket");
  await page.goBack();
  await expect(title).toHaveText("shop");
  await expect.poll(() => depth(page)).toBe(0);
  await page.goForward();
  await expect(title).toHaveText("basket");
  await page.goBack();
  await expect(title).toHaveText("shop");
});

test("a link that closes it leads to a page that takes a while @engines", async ({ page }) => {
  await open(page, "Pages");
  await press(page, "Menu");
  await page.getByRole("link", { name: "Slow basket" }).click();
  await expect(page.getByRole("navigation")).toBeHidden();
  await expect(page.getByRole("heading")).toHaveText("basket");
  await page.goBack();
  await expect(page.getByRole("heading")).toHaveText("shop");
  await expect.poll(() => depth(page)).toBe(0);
});

test("beside records with an address of their own @engines", async ({ page }) => {
  const loaded = page.waitForResponse((answer) => answer.request().isNavigationRequest());
  await open(page, "Records");
  const body = await (await loaded).text();
  await page.route(/\?guest=2$/, (route) => route.fulfill({ contentType: "text/html", body }));
  const record = page.getByRole("region", { name: "Guest 2" });
  const query = () => new URL(page.url()).search;
  // The list closes in the press that opens the record.
  await press(page, "Go to");
  await press(page, "Guest 2");
  await page.waitForTimeout(400);
  await expect(record).toBeVisible();
  expect(query()).toBe("?guest=2");
  // Back closes the question alone, and then the record.
  await press(page, "Delete");
  await page.goBack();
  await expect(page.getByRole("button", { name: "Yes" })).toBeHidden();
  await expect(record).toBeVisible();
  // Both close in one press, and nothing comes back.
  await press(page, "Delete");
  await press(page, "Yes");
  await page.waitForTimeout(400);
  await expect(record).toBeHidden();
  expect(query()).toBe("");
  expect(await depth(page)).toBe(0);
  // After a reload with a record open Back closes it, and the page finds its place again later.
  await press(page, "Go to");
  await press(page, "Guest 2");
  await expect(record).toBeVisible();
  await page.reload();
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await expect(record).toBeVisible();
  await page.goBack();
  await expect(record).toBeHidden();
  expect(query()).toBe("");
  await expect.poll(() => page.evaluate(() => history.scrollRestoration)).toBe("auto");
});
