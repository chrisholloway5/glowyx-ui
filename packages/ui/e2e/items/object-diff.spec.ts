import { expect, test } from "@playwright/test";
import { openPiece } from "../pieces/page.js";

test("long values break at 320 px, also nested in a tree", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPiece(page, { id: "object-diff", show: "object-diff-list-by-key" });
  await expect(page.getByText("changed, not shown")).toBeVisible();
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(over).toBeLessThanOrEqual(0);
});

test("the switch is used with a key and shows what is the same", async ({ page }) => {
  await openPiece(page, { id: "object-diff", show: "object-diff-basic" });
  const only = page.getByRole("switch", { name: "Only what changed" });
  await only.press("Space");
  await expect(page.getByText("Rua das Flores 4")).toBeVisible();
  await expect(only).toBeFocused();
});
