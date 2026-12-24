import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/add-on-picker.fixture");

test("sending goes to the first group that lacks something, also to one that has just opened", async ({
  page,
}) => {
  await openPage(page);
  const send = page.getByRole("button", { name: "Send", exact: true });
  await send.click();
  await expect(page.getByRole("radio", { name: "Water" })).toBeFocused();
  await expect(page.getByText("Choose 1").first()).toBeVisible();
  // The arrow keys choose, and what opens below is the next stop.
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: /^Latte/ })).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("radio", { name: "Small" })).toBeFocused();
  await page.getByRole("button", { name: /Garlic/ }).focus();
  await send.click();
  await expect(page.getByRole("radio", { name: "Small" })).toBeFocused();
});

test("the last row keeps the corners of the frame, also with a closed group after it", async ({
  page,
}) => {
  await openPage(page);
  const latte = page.locator("[data-slot=add-on-option]", { hasText: "Latte" });
  await expect(latte).not.toHaveCSS("border-bottom-left-radius", "0px");
  await latte.click();
  await expect(latte).toHaveCSS("border-bottom-left-radius", "0px");
});

test("a plain form refuses a group with less than it asks for", async ({ page }) => {
  await openPage(page);
  await page.getByText("Salad").click();
  await page.getByRole("button", { name: "Send plainly" }).click();
  await expect(page.getByRole("checkbox", { name: "Chips" })).toBeFocused();
});

test("a press on plus at the limit says so in the row, and the price stays where it is", async ({
  page,
}) => {
  await openPage(page);
  const price = page.getByText("+€0.90").first();
  const before = await price.boundingBox();
  await page.getByRole("button", { name: "Add Garlic" }).click();
  await page.getByRole("button", { name: "Add Chilli" }).click();
  expect(await price.boundingBox()).toEqual(before);
  await page.getByRole("button", { name: "Increase quantity of Garlic" }).click({ force: true });
  await expect(page.locator("[data-slot=add-on-option]", { hasText: "Garlic" })).toContainText(
    "Up to 2: take one out first",
  );
  await expect(page.locator("[data-slot=add-on-refusal]")).toHaveCount(1);
});
