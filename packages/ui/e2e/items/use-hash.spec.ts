import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-hash");

const hash = (page: Page) => page.getByRole("status");
const place = (page: Page) => page.evaluate(() => scrollY);
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
/** Whether the browser itself takes the section for the one that the address names. */
const isTarget = (page: Page) =>
  page.locator("#terms").evaluate((section) => section.matches(":target"));

test("names a section without going there, or goes there as a link would", async ({ page }) => {
  await open(page, "Sections");
  await page.evaluate(() => history.replaceState({ idx: 4 }, "", "?q=tea"));
  const entries = await page.evaluate(() => history.length);
  await press(page, "Name it");
  await expect(hash(page)).toHaveText("terms");
  expect(await place(page)).toBe(0);

  await press(page, "Go there");
  await expect.poll(() => place(page)).toBeGreaterThan(2000);
  expect(await isTarget(page)).toBe(true);
  expect(
    await page.evaluate(() => [location.search + location.hash, history.state, history.length]),
  ).toEqual(["?q=tea#terms", { idx: 4 }, entries]);
});

test("Back returns after a push and after a link", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Sections");
  for (const go of [
    () => press(page, "Go there and back"),
    () => page.getByRole("link", { name: "Terms" }).click(),
  ]) {
    await go();
    await expect(hash(page)).toHaveText("terms");
    await expect.poll(() => place(page)).toBeGreaterThan(2000);
    await page.goBack();
    await expect(hash(page)).toHaveText("");
  }
});

test("never paints the server's value once React has taken over", async ({ page }) => {
  await open(page, "Sections");
  await expect.poll(() => page.evaluate(() => window.painted.length)).toBeGreaterThan(4);
  expect(await page.evaluate(() => [...new Set(window.painted)])).toEqual([""]);
});
