import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("escalation-policy");

test.use({ viewport: { width: 320, height: 640 } });

test("keeps the focus in the minutes while a step moves, and fits a phone", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Editing");
  await page.getByRole("button", { name: "Edit step 1" }).press("Enter");
  const field = page.getByRole("spinbutton");
  await expect(field).toBeFocused();
  await field.fill("20");
  await expect(page.getByRole("listitem").nth(1)).toContainText("After 20 min");
  await expect(field).toBeFocused();
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(wide).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "Done" }).press("Enter");
  await expect(page.getByRole("button", { name: "Edit step 2" })).toBeFocused();
});
