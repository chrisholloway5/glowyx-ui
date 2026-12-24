import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/data-table-filters.fixture");

test("its own width decides between buttons and one button with a drawer", async ({ page }) => {
  await open(page);
  const wide = page.locator("#w600");
  await expect(wide.getByRole("button", { name: /^Filter by/ })).toHaveCount(3);
  await expect(wide.getByRole("button", { name: "Filters" })).toBeHidden();

  const narrow = page.locator("#w320");
  await expect(narrow.getByRole("button", { name: /^Filter by/ })).toHaveCount(0);
  await narrow.getByRole("button", { name: "Filters" }).click();
  const drawer = page.getByRole("dialog", { name: "Filters" });
  await drawer.getByRole("spinbutton", { name: "From" }).fill("35");
  await drawer.getByRole("button", { name: "Show 5 rows" }).click();
  await expect(drawer).toBeHidden();
  await expect(narrow.locator("output")).toHaveText("5");
  // The last chip gives the focus to the button that can be seen.
  await narrow.getByRole("button", { name: /^Remove/ }).click();
  await expect(narrow.getByRole("button", { name: "Filters" })).toBeFocused();
});

test("a long list is used by keyboard alone, and scrolls along", async ({ page }) => {
  await open(page);
  const button = page.locator("#w600").getByRole("button", { name: "Filter by Room" });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("searchbox", { name: "Search Room" })).toBeFocused();
  for (let i = 0; i < 15; i++) await page.keyboard.press("ArrowDown");
  await expect(page.locator(":focus")).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Space");
  await expect(page.locator("#w600 output")).toHaveText("1");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(
    page.locator("#w600").getByRole("button", { name: /^Filter by Room: / }),
  ).toBeFocused();
});

test("a text's field has the focus, and what was typed last isn't lost", async ({ page }) => {
  await open(page);
  const root = page.locator("#w600");
  await root.getByRole("button", { name: "Filter by Tree" }).click();
  const field = page.getByRole("textbox", { name: "Tree: Text" });
  await expect(field).toBeFocused();
  // Slower than the pause, so that answers come in between.
  await field.pressSequentially("maple", { delay: 320 });
  await expect(field).toHaveValue("maple");
  await field.press("Backspace");
  await page.keyboard.press("Escape");
  await expect(root.getByRole("button", { name: "Filter by Tree: mapl" })).toBeVisible();
});
