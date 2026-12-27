import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("scope-picker");

test.use({ viewport: { width: 320, height: 640 } });

test("is chosen with the keyboard in its popover, which fits a phone", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Field");
  const trigger = page.getByRole("button", { name: /No unit chosen/ });
  await trigger.press("Enter");
  await page.getByRole("button", { name: "Show the units below Sales" }).press("Enter");
  await page.getByRole("checkbox", { name: /research unit/ }).press("Space");
  await expect(page.getByRole("checkbox", { name: /research unit/ })).toBeChecked();
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(wide).toBeLessThanOrEqual(0);
  await page.getByRole("checkbox", { name: "Sales" }).press("Shift+F10");
  await expect(page.getByRole("menuitem", { name: "Only this one" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /research unit/ })).toBeFocused();
});
