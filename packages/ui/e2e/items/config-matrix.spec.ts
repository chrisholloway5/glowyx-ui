import { expect, test } from "@playwright/test";
import { openPiece } from "../pieces/page.js";

const show = { id: "config-matrix", show: "config-matrix-basic" };

test("copies from a cell's menu with the keyboard, and asks for a protected place", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const button = page.getByRole("button", {
    name: "Copy TIMEOUT_SECONDS of live to another place",
  });
  await button.press("Enter");
  await page.getByRole("menuitem", { name: "Copy to Staging" }).press("Enter");
  await expect(button).toBeFocused();
  const source = page.getByRole("button", { name: "Copy BANNER of test to another place" });
  await source.press("Enter");
  await page.getByRole("menuitem", { name: "Copy to Live" }).press("Enter");
  await expect(page.getByRole("alertdialog")).toContainText("Live is protected");
  await page.getByRole("button", { name: "Copy", exact: true }).press("Enter");
  await expect(source).toBeFocused();
});

test("needs no sideways scrolling at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPiece(page, show);
  await expect(page.getByRole("table")).toBeVisible();
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(over).toBeLessThanOrEqual(0);
});
