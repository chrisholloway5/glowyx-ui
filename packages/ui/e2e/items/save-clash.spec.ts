import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("save-clash");

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("with the keyboard: Save goes to the first open field, arrows choose, long values stay inside", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Narrow");
  await page.getByRole("button", { name: "Save" }).focus();
  await page.keyboard.press("Enter");
  const title = page.getByRole("radiogroup", { name: "Title" });
  await expect(title.getByRole("radio").first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(title.getByRole("radio", { name: /Ben/ })).toBeChecked();
  const root = page.locator("[data-slot=save-clash]");
  expect(await root.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
});
