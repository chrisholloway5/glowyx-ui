import { expect, type Page, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("email-field");

const input = (page: Page) => page.locator("[data-slot=email-field-input]");
const line = (page: Page) => page.locator("[data-slot=email-field-suggestion]");
const send = (page: Page) => page.getByRole("button", { name: "Send" });

test("a click on Send counts, though the question comes in above it", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Plain");
  await input(page).pressSequentially("ada@gmial.com");
  const before = await send(page).boundingBox();
  if (!before) throw new Error("not drawn");
  // By hand: a click by name would first wait for the button to stand still.
  await page.mouse.move(before.x + 20, before.y + 4);
  await page.mouse.down();
  await expect(input(page)).not.toBeFocused();
  await page.mouse.up();
  await expect(page.locator("output")).toHaveText("ada@gmial.com");
  await expect(line(page)).toHaveText("Did you mean ada@gmail.com?");
});

test("Tab leads to the suggestion, and Enter takes it", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Plain");
  await input(page).pressSequentially("Ada+news@gmial.com");
  await input(page).evaluate((node) => node.blur());
  await input(page).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Use Ada+news@gmail.com" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(input(page)).toBeFocused();
  await expect(line(page)).toHaveCount(0);
  // The caret is at the end.
  await page.keyboard.type("x");
  await expect(input(page)).toHaveValue("Ada+news@gmail.comx");
});

test("an accent passes the browser's check, and half an address doesn't", async ({ page }) => {
  await open(page, "Plain");
  await input(page).fill("jörg@müller");
  await input(page).press("Enter");
  await expect(page.locator("output")).toHaveText("");
  await input(page).fill("jörg@müller.example");
  await input(page).press("Enter");
  await expect(page.locator("output")).toHaveText("jörg@müller.example");
});

test("the keys work in a field that completes, and the list is as wide as it is", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await open(page, "Completing");
  await input(page).pressSequentially("da@g");
  const popup = page.locator("[data-slot=autocomplete-content]");
  await expect(popup).toHaveCSS("opacity", "1");
  expect((await popup.boundingBox())?.width).toBeCloseTo(280, 0);
  await page.keyboard.press("Home");
  await page.keyboard.type("a");
  await expect(input(page)).toHaveValue("ada@g");
  await page.getByRole("option", { name: "ada@gmx.net" }).click();
  await expect(input(page)).toHaveValue("ada@gmx.net");
  await expect(input(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("output")).toHaveText("ada@gmx.net");
  expect(errors).toEqual([]);
});

test("nothing moves with reserveLine", async ({ page }) => {
  await open(page, "Steady");
  const before = await send(page).boundingBox();
  await input(page).fill("ada@gmial.com");
  await input(page).evaluate((node) => node.blur());
  await expect(line(page)).toBeVisible();
  expect(await send(page).boundingBox()).toEqual(before);
});
