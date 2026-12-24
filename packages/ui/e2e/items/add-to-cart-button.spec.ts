import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/add-to-cart-button.fixture");

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });

async function widthOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It isn't drawn.");
  return box.width;
}

test("a double click adds one, and the button keeps its width and the focus", async ({ page }) => {
  await openPage(page);
  const cup = button(page, /, Cup$/);
  const width = await widthOf(cup);
  await cup.dblclick();
  await expect(cup).toBeFocused();
  expect(await widthOf(cup)).toBe(width);
  await expect(cup).toHaveAccessibleName(/^Added/);
  expect(await widthOf(cup)).toBe(width);
  await expect(cup).toBeFocused();
  await expect(page.locator("output").first()).toHaveText("1");
});

test("the focus goes to the plus of the stepper, and from the bin back", async ({ page }) => {
  await openPage(page);
  await button(page, /^Add to cart ?, Plate$/).focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Increase quantity of Plate")).toBeFocused();
  await button(page, "Remove Plate").focus();
  await page.keyboard.press("Enter");
  await expect(button(page, /^Add to cart ?, Plate$/)).toBeFocused();
});

test("with fullWidth the stepper is as wide as the button was", async ({ page }) => {
  await openPage(page);
  expect(await widthOf(button(page, /^Add to cart ?, Bowl$/))).toBe(300);
  await button(page, /^Add to cart ?, Bowl$/).click();
  expect(await widthOf(page.getByRole("group", { name: "Quantity, Bowl" }))).toBe(300);
});

test("a word that is too long for the button wraps in it", async ({ page }) => {
  await openPage(page);
  const text = button(page, /, Hat$/)
    .locator("[data-slot=add-to-cart-button-text]")
    .first();
  expect(await text.evaluate((span) => span.scrollWidth - span.clientWidth)).toBeLessThanOrEqual(0);
  // It isn't broken before it has to be.
  const short = button(page, /, Cup$/)
    .locator("[data-slot=add-to-cart-button-text]")
    .first();
  expect((await short.boundingBox())?.height).toBeLessThan(30);
});
