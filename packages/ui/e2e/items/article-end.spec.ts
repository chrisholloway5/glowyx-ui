import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

test("takes a No and what was missing from the keys alone, on a narrow phone", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPiece(page, { id: "article-end", show: "block" });
  const no = page.getByRole("radio", { name: "No" });
  await page.getByRole("radio", { name: "Yes" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(no).toBeFocused();
  await expect(no).toBeChecked();
  // It asks, and leaves the focus where it is.
  const field = page.getByRole("textbox");
  await expect(field).toBeVisible();
  await expect(no).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(field).toBeFocused();
  await page.keyboard.type("How long it took");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByText("Thank you.")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
