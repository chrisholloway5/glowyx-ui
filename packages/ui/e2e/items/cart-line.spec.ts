import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/cart-line.fixture");

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const line = (page: Page, index: number) => page.getByRole("listitem").nth(index);
const part = (page: Page, name: string) => line(page, 0).locator(`[data-slot=cart-line-${name}]`);

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It isn't drawn.");
  return box;
}

test("removing moves the focus to Undo, and Undo moves it back", async ({ page }) => {
  await openPage(page);
  await button(page, "Remove Linen shirt").focus();
  await page.keyboard.press("Enter");
  await expect(button(page, "Undo removing Linen shirt")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button(page, "Remove Linen shirt")).toBeFocused();
});

test("a removed line folds, and the one below slides up", async ({ page }) => {
  await openPage(page);
  const before = await boxOf(line(page, 1));
  await button(page, "Remove Linen shirt").click();
  await expect.poll(async () => (await boxOf(line(page, 0))).height).toBeLessThan(80);
  expect((await boxOf(line(page, 1))).y).toBeLessThan(before.y);
});

test("wide, the price stands at the end of the title's row", async ({ page }) => {
  await openPage(page);
  const title = await boxOf(part(page, "title"));
  const price = await boxOf(part(page, "price"));
  const options = await boxOf(part(page, "options"));
  expect(price.y).toBe(title.y);
  expect(price.x).toBeGreaterThanOrEqual(title.x + title.width);
  // The second line of the price doesn't push the options down.
  expect(options.y - (title.y + title.height)).toBeLessThanOrEqual(2);
});

test("at 320px quantity and price share a row, and a long word stays inside", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPage(page);
  const picture = await boxOf(part(page, "image"));
  const quantity = await boxOf(part(page, "quantity"));
  const price = await boxOf(part(page, "price"));
  expect(quantity.y).toBeGreaterThanOrEqual(picture.y + picture.height);
  expect(price.y).toBeLessThan(quantity.y + quantity.height);
  expect(price.y + price.height).toBeGreaterThan(quantity.y);
  expect(price.x).toBeGreaterThanOrEqual(quantity.x + quantity.width);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});

test("in a narrow column a compact line keeps title, quantity and a high price apart", async ({
  page,
}) => {
  await page.setViewportSize({ width: 264, height: 800 });
  await openPage(page);
  const title = await boxOf(line(page, 2).locator("[data-slot=cart-line-title]"));
  const amount = await boxOf(line(page, 2).locator("[data-slot=price-current]"));
  expect(amount.x).toBeGreaterThanOrEqual(title.x + title.width);
  const number = await boxOf(line(page, 2).locator("[data-slot=quantity-stepper-number]"));
  const plus = await boxOf(line(page, 2).locator("[data-slot=quantity-stepper-increment]"));
  expect(plus.x).toBeGreaterThanOrEqual(number.x + number.width);
  const label = line(page, 2).locator("[data-slot=cart-line-option-label]");
  const text = await boxOf(label);
  expect(text.x + text.width).toBeLessThanOrEqual(title.x + title.width + 1);
});
