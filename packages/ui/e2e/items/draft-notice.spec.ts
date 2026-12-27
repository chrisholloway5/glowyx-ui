import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("draft-notice");

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("after a press with the mouse the time runs on, and the focus ends on the first empty field", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Form");
  await page.getByRole("button", { name: /^Throw it away/ }).click();
  await expect(page.getByRole("button", { name: /^Undo/ })).toBeFocused();
  await page.mouse.move(0, 600);
  await expect(page.getByRole("region")).toHaveCount(0);
  await expect(page.locator("body")).toHaveAttribute("data-thrown", "1");
  await expect(page.getByRole("textbox", { name: "Title" })).toBeFocused();
});

test("with the keyboard the time waits on Undo, and the narrow notice stays inside", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Form");
  await page.getByRole("button", { name: /^Throw it away/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Undo/ })).toBeFocused();
  await page.waitForTimeout(1200);
  await expect(page.getByRole("button", { name: /^Undo/ })).toBeVisible();
  await expect(page.locator("body")).not.toHaveAttribute("data-thrown");
  const overflow = await page.getByRole("region").evaluate((e) => e.scrollWidth - e.clientWidth);
  expect(overflow).toBe(0);
});

test("a held Enter goes no further than Undo", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Form");
  await page.getByRole("button", { name: /^Throw it away/ }).focus();
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(page.getByRole("button", { name: /^Undo/ })).toBeFocused();
});
