import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("on-duty");

test.use({ viewport: { width: 320, height: 640 } });

test("fits a phone, and the question before standing in can be left", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Long");
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(wide).toBeLessThanOrEqual(0);
  const button = page.getByRole("button", { name: /^Stand in for / });
  await button.press("Enter");
  const dialog = page.getByRole("alertdialog");
  await expect(dialog.locator(":focus")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(button).toBeFocused();
});
