import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/quantity-stepper.fixture");

const control = (page: Page, item: string) =>
  page.getByRole("group", { name: `Quantity, ${item}`, exact: true });
const field = (page: Page, item: string) =>
  page.getByRole("textbox", { name: `Quantity, ${item}`, exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It isn't drawn.");
  return box;
}

test("the buttons stay where they are from one digit to two", async ({ page }) => {
  await openPage(page);
  const plus = button(page, "Increase quantity of Cup");
  const before = { group: await boxOf(control(page, "Cup")), plus: await boxOf(plus) };
  await plus.click();
  await expect(field(page, "Cup")).toHaveValue("10");
  expect(await boxOf(control(page, "Cup"))).toEqual(before.group);
  expect(await boxOf(plus)).toEqual(before.plus);
});

test("vertical, it is as narrow as one button, with the plus on top", async ({ page }) => {
  await openPage(page);
  expect((await boxOf(control(page, "Bowl"))).width).toBe(40);
  const plus = await boxOf(button(page, "Increase quantity of Bowl"));
  const minus = await boxOf(button(page, "Decrease quantity of Bowl"));
  expect(plus.y).toBeLessThan(minus.y);
});

test("the first click selects the number, so that typing replaces it", async ({ page }) => {
  await openPage(page);
  await field(page, "Cup").click();
  await page.keyboard.type("42");
  await expect(field(page, "Cup")).toHaveValue("42");
  await page.keyboard.press("ArrowUp");
  await expect(field(page, "Cup")).toHaveValue("43");
});

test("holding a button goes on until it is let go", async ({ page }) => {
  await openPage(page);
  const { x, y } = await boxOf(button(page, "Increase quantity of Cup"));
  await page.mouse.move(x + 10, y + 10);
  await page.mouse.down();
  await expect.poll(async () => Number(await field(page, "Cup").inputValue())).toBeGreaterThan(12);
  await page.mouse.up();
  const reached = await field(page, "Cup").inputValue();
  await page.waitForTimeout(300);
  await expect(field(page, "Cup")).toHaveValue(reached);
});

test("Add opens beside itself and keeps the focus, and the bin gives it back", async ({ page }) => {
  await openPage(page);
  const add = button(page, "Add Plate");
  const before = await boxOf(add);
  await add.focus();
  await page.keyboard.press("Enter");
  const plus = button(page, "Increase quantity of Plate");
  await expect(plus).toBeFocused();
  expect(await boxOf(plus)).toEqual(before);
  await button(page, "Remove Plate").focus();
  await page.keyboard.press("Enter");
  await expect(add).toBeFocused();
});

test("in a narrow box its number never lies over the plus", async ({ page }) => {
  await openPage(page);
  await control(page, "Cup").evaluate((group) => {
    const narrow = document.createElement("div");
    narrow.style.cssText = "width:80px";
    group.replaceWith(narrow);
    narrow.append(group);
  });
  const number = await boxOf(field(page, "Cup"));
  const plus = await boxOf(button(page, "Increase quantity of Cup"));
  expect(number.x + number.width).toBeLessThanOrEqual(plus.x + 0.5);
});
