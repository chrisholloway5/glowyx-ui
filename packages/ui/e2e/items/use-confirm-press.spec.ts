import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-confirm-press");

test("asks after a double click, takes Escape for itself, and confirms with two presses", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "InDialog");
  await page.getByRole("button", { name: "Open" }).click();
  const dialog = page.getByRole("dialog");
  const button = dialog.getByRole("button", { name: /delete/i });
  await button.dblclick();
  await expect(button).toHaveText("Press again to delete");
  await page.keyboard.press("Escape");
  await expect(button).toHaveText("Delete");
  await expect(dialog).toBeVisible();

  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveText("Press again to delete");
  await page.keyboard.press("Tab");
  await expect(button).toHaveText("Delete");

  await button.click();
  await page.waitForTimeout(550);
  await button.click();
  await expect(dialog.getByText("Gone")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});
