import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("escalation-policy");

test.use({ viewport: { width: 320, height: 640 } });

test("keeps the focus in the minutes while a step moves, and fits a phone", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Editing");
  await page.getByRole("button", { name: "Edit step 1" }).press("Enter");
  const field = page.getByRole("textbox", { name: "Minutes after the fault" });
  await expect(field).toBeFocused();
  // Digit by digit: the step moves after the second one, and the third still goes to the end.
  await field.press("ControlOrMeta+a");
  await page.keyboard.type("150");
  await expect(page.getByRole("listitem").nth(1)).toContainText("After 150 min");
  await expect(field).toHaveValue("150");
  await expect(field).toBeFocused();
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(wide).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "Done" }).press("Enter");
  await expect(page.getByRole("button", { name: "Edit step 2" })).toBeFocused();
});
