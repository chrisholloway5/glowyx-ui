import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/currency-input.fixture", "body{margin:0}");
const amount = (page: Page) => page.getByRole("textbox", { name: "Amount" });
const selection = (page: Page) =>
  amount(page).evaluate((element: HTMLInputElement) => [
    element.selectionStart,
    element.selectionEnd,
  ]);
const sent = (page: Page) =>
  page
    .locator("form")
    .evaluate((form: HTMLFormElement) => Object.fromEntries(new FormData(form).entries()));

test("Tab selects all of the amount, so that the next digit replaces it", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  await expect(amount(page)).toHaveValue("1,234,567.50");
  // From the front of the page. Safari's Tab passes by buttons, but not by an input.
  await page.keyboard.press("Tab");
  await expect(amount(page)).toBeFocused();
  await expect(amount(page)).toHaveValue("1234567.50");
  expect(await selection(page)).toEqual([0, 10]);
  await page.keyboard.type("89");
  await expect(amount(page)).toHaveValue("89");
  await amount(page).blur();
  await expect(amount(page)).toHaveValue("89.00");
});

test("a click puts the caret where it was made, though the groups go", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  const box = await amount(page).boundingBox();
  if (!box) throw new Error("not drawn");
  // Behind the first digit, which no separator moves.
  await page.mouse.click(box.x + 9, box.y + box.height / 2);
  await expect(amount(page)).toHaveValue("1234567.50");
  expect(await selection(page)).toEqual([1, 1]);
  await page.keyboard.type("9");
  await expect(amount(page)).toHaveValue("19234567.50");
  // Behind the end.
  await amount(page).blur();
  await page.mouse.click(box.x + box.width - 4, box.y + box.height / 2);
  await expect(amount(page)).toHaveValue("19234567.50");
  expect(await selection(page)).toEqual([11, 11]);
});

test("a currency is chosen with the keys, and the focus goes back to its button", async ({
  page,
}) => {
  await openPage(page);
  const currency = page.getByRole("combobox", { name: /^Currency/ });
  await currency.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByPlaceholder("Find a currency")).toBeFocused();
  await page.keyboard.type("yen");
  await expect(page.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(currency).toBeFocused();
  await expect(currency).toHaveAccessibleName("Currency, Japanese Yen JPY");
  await expect(amount(page)).toHaveValue("1,234,568");
  expect(await sent(page)).toEqual({ amount: "1234568", currency: "JPY" });
});

test("the browser holds back an amount above the limit and takes people to it", {
  tag: "@engines",
}, async ({ page }) => {
  await openPage(page);
  await page.evaluate(() => window.addEventListener("submit", (event) => event.preventDefault()));
  await amount(page).fill("5000001");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(amount(page)).toBeFocused();
  const isValid = () =>
    page.locator("form").evaluate((form: HTMLFormElement) => form.checkValidity());
  expect(await isValid()).toBe(false);
  await amount(page).fill("4999");
  await amount(page).blur();
  expect(await isValid()).toBe(true);
});

test("the wheel changes nothing", async ({ page }) => {
  await openPage(page);
  await amount(page).click();
  await page.mouse.wheel(0, 200);
  await expect(amount(page)).toHaveValue("1234567.50");
});
