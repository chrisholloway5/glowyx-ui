import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const id = "log-search";

test("searching, narrowing by a value and the Back button @engines", async ({ page }) => {
  await openPiece(page, { id, show: "block" });
  const status = page.locator("[data-slot=log-search-status]");
  await expect(status).toContainText("Narrow the search");
  await page.getByRole("button", { name: /^error/ }).click();
  await expect(page.getByRole("searchbox", { name: "Search logs" })).toHaveValue("level:error");
  await page.locator("[data-slot=log-search-entry]").first().click();
  await page
    .getByRole("button", { name: /^Without this: Service / })
    .first()
    .click();
  await expect(page.getByRole("searchbox")).toHaveValue(/^level:error -service:\w+$/);
  // The row with the button has gone: the focus is on what is said of the new search.
  await expect(status).toBeFocused();
  await page.goBack();
  await expect(page.getByRole("searchbox")).toHaveValue("level:error");
});

test("the bars are one stop, and a press narrows the time", async ({ page }) => {
  await openPiece(page, { id, show: "block" });
  const bars = page.getByRole("list", { name: "Entries over time" }).getByRole("button");
  await bars.nth(0).focus();
  await page.keyboard.press("ArrowRight");
  await expect(bars.nth(1)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect.poll(() => page.evaluate(() => location.search)).toContain("log-from=");
  await expect(page.locator("[data-slot=log-search-status]")).toBeFocused();
});

test("on 320 px nothing sticks out, with an entry open", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openPiece(page, { id, show: "block" });
  await page.locator("[data-slot=log-search-entry]").first().click();
  await expect(page.getByRole("group", { name: "All values" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
