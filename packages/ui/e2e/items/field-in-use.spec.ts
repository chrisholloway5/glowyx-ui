import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("field-in-use");

test("theirs keeps the focus and the caret, and can be copied but not changed", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Theirs");
  const title = page.getByRole("textbox", { name: "Title" });
  await title.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.getByTestId("arrive").hover();
  await expect(title).toHaveAttribute("aria-readonly", "true");
  await expect(title).toBeFocused();
  await page.keyboard.type("zz");
  await expect(title).toHaveValue("Summer");
  await page.getByTestId("type").hover();
  await expect(title).toHaveValue("Summer plan for everybody");
  expect(await title.evaluate((element: HTMLInputElement) => element.selectionStart)).toBe(2);
  await expect(title).toHaveAccessibleDescription("Ben is editing this");
  // In a Form it still has its value, also while it is theirs.
  await title.press("Enter");
  await expect(page.locator("body")).toHaveAttribute("data-sent", "Summer plan for everybody");
});
