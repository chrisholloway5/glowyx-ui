import { expect, type Page, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-back-to-close");

const panel = (page: Page) => page.getByRole("region", { name: "Filters" });
const dialog = (page: Page) => page.getByRole("dialog", { name: "Colours" });
const press = (page: Page, name: string) => page.getByRole("button", { name }).click();
/** Of our own entries, as the page sees it. */
const depth = (page: Page) => page.evaluate(() => history.state?.glowyxLayers ?? 0);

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
});
