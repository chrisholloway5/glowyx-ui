import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/coupon-field.fixture");

const link = (page: Page) => page.getByRole("button", { name: "Add a discount code" });
const field = (page: Page) => page.getByRole("textbox", { name: "Discount code" });
const applyButton = (page: Page) => page.getByRole("button", { name: "Apply" });

const selected = (page: Page) =>
  field(page).evaluate((input: HTMLInputElement) =>
    input.value.slice(input.selectionStart ?? 0, input.selectionEnd ?? 0),
  );

test("a refused code is selected when somebody clicks into it again", async ({ page }) => {
  await openPage(page);
  await link(page).click();
  await expect(field(page)).toBeFocused();
  await page.keyboard.type("OLD");
  const width = (await applyButton(page).boundingBox())?.width;
  await applyButton(page).click();
  // The spinner is there, over the word.
  await expect(page.locator("[data-slot=coupon-field-spinner]")).toBeVisible();
  expect((await applyButton(page).boundingBox())?.width).toBe(width);
  await expect(page.getByRole("alert")).toContainText("Expired on 3 May.");
  await field(page).click();
  await expect.poll(() => selected(page)).toBe("OLD");
  // Only the click that brings the focus does it: the next one places the caret.
  await field(page).click();
  await expect.poll(() => selected(page)).toBe("");
});

test("the focus stays with the keyboard from the link to the chip and back", async ({ page }) => {
  await openPage(page);
  await link(page).focus();
  await page.keyboard.press("Enter");
  await expect(field(page)).toBeFocused();
  await page.keyboard.type("SPRING");
  await page.keyboard.press("Enter");
  await expect(field(page)).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Discount code" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Remove code SPRING" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(field(page)).toBeFocused();
  await expect(page.locator("output")).toHaveText("0");
});
