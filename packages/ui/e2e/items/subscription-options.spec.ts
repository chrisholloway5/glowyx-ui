import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/subscription-options.fixture");
const way = (page: Page, name: RegExp) => page.getByRole("radio", { name });
const cards = (page: Page) => page.locator("[data-slot=subscription-options]");

test("a press on the price or the terms chooses the card, and nothing moves", async ({ page }) => {
  await openPage(page);
  const before = await cards(page).boundingBox();
  await page.getByText("€20.00", { exact: true }).click();
  await expect(way(page, /^Once/)).toBeChecked();
  await page.getByText("Pause or stop whenever you like.").click();
  await expect(way(page, /^Regularly/)).toBeChecked();
  expect(await cards(page).boundingBox()).toEqual(before);
});

test("a press on the list opens it and chooses its card", async ({ page }) => {
  await openPage(page);
  await page.getByRole("combobox", { name: "Every" }).click();
  await expect(way(page, /^Regularly/)).toBeChecked();
  await page.getByRole("option", { name: "month" }).click();
  await expect(way(page, /every month/)).toBeChecked();
  await expect(page.getByRole("combobox", { name: "Every" })).toBeFocused();
});

test("the list comes after its radio button", async ({ page }) => {
  await openPage(page);
  await way(page, /^Regularly/).click();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("combobox", { name: "Every" })).toBeFocused();
});
