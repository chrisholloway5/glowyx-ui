import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("tax-id-field");

const input = (page: Page) => page.getByRole("textbox", { name: "VAT number" });
const line = (page: Page) => page.locator("[data-slot=tax-id-field-message]");
const send = (page: Page) => page.getByRole("button", { name: "Send" });

test("a press on Send counts, though the warning takes a second line", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Narrow");
  // In a font in which the hint takes one line at this width, and the warning two.
  await page.addStyleTag({ content: "body{font-family:Arial,sans-serif}" });
  await input(page).pressSequentially("atu 1234");
  const before = await send(page).boundingBox();
  if (!before) throw new Error("not drawn");
  // By hand: a click by name would first wait for the button to stand still.
  await page.mouse.move(before.x + 20, before.y + 4);
  await page.mouse.down();
  await expect(input(page)).not.toBeFocused();
  await page.mouse.up();
  await expect(page.locator("output")).toHaveText("atu 1234");
  await expect(line(page)).toContainText("Should look like");
  expect((await send(page).boundingBox())?.y).toBeGreaterThan(before.y);
});

test("a press on Send sends the tidy number", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Plain");
  await input(page).pressSequentially("u 1234 5678");
  await send(page).click();
  await expect(page.locator("output")).toHaveText("ATU12345678");
});

test("Enter sends the tidy number, and the caret stays at its end", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Plain");
  await input(page).pressSequentially("u 1234 5678");
  await page.keyboard.press("Enter");
  await expect(page.locator("output")).toHaveText("ATU12345678");
  await expect(input(page)).toBeFocused();
  await page.keyboard.type("9");
  await expect(input(page)).toHaveValue("ATU123456789");
});

test("nothing below moves while a number is checked", async ({ page }) => {
  await open(page, "Checked");
  const before = await send(page).boundingBox();
  await input(page).pressSequentially("ATU12345678");
  await expect(line(page)).toContainText("Registered to");
  // Its name is of one line, and in its own direction inside the sentence.
  expect(await send(page).boundingBox()).toEqual(before);
});

test("a long name from the register doesn't widen the field", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "LongName");
  await expect(line(page)).toContainText("Registered to");
  expect((await input(page).boundingBox())?.width).toBeLessThanOrEqual(200);
});
