import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-text-format.fixture");

/** The field with a bar where the caret is. */
const seen = (page: Page) =>
  page.getByLabel("Card").evaluate((element) => {
    const { value, selectionStart } = element as HTMLInputElement;
    return `${value.slice(0, selectionStart ?? 0)}|${value.slice(selectionStart ?? 0)}`;
  });

// Each engine puts the caret somewhere else when a script writes the text.
test("keeps the caret where people work", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const field = page.getByLabel("Card");
  await field.focus();
  await field.evaluate((element) => (element as HTMLInputElement).setSelectionRange(2, 2));
  for (const [key, after] of [
    ["9", "129|3 4567 8"],
    ["9", "1299| 3456 78"],
    // Refused, so nothing moves.
    ["x", "1299| 3456 78"],
    ["0", "1299 0|345 678"],
    ["Backspace", "1299| 3456 78"],
    // Only the space would go, so the digit after it goes too.
    ["Delete", "1299| 4567 8"],
    ["End", "1299 4567 8|"],
    ["5", "1299 4567 85|"],
  ] as const) {
    await page.keyboard.press(key);
    await expect.poll(() => seen(page), key).toBe(after);
  }
});
