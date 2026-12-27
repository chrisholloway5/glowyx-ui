import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("store-credit");

test("on a phone a card is ticked anywhere, and a part of it is typed", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page, "Checkout");
  await page.getByText("€50.00", { exact: true }).click();
  const card = page.getByRole("checkbox", { name: "Gift card ending in 4242" });
  await expect(card).toBeChecked();
  const field = page.getByRole("textbox", { name: "Amount to use Gift card ending in 4242" });
  const sign = page.locator("[data-slot=currency-input-sign]");
  const [signBox, fieldBox] = [await sign.boundingBox(), await field.boundingBox()];
  if (!signBox || !fieldBox) throw new Error("The field isn't drawn");
  // The sign stands beside the amount and not above it.
  expect(signBox.y + signBox.height / 2).toBeGreaterThan(fieldBox.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  await field.fill("20");
  await field.press("Enter");
  await expect(page.getByText("€30.00 of €50.00 stay on it")).toBeVisible();
  await expect(page.locator("[data-slot=store-credit-left]")).toHaveText("Left to pay €1,242.40");
  await page.getByText("Up to €50.00").click();
  await expect(card).toBeChecked();
  await expect(field).toHaveValue("20.00");
  expect(page.url()).not.toContain("sent");
});

test("a card is added with the keyboard alone", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Checkout", { host: "reset" });
  await page.getByRole("button", { name: "Add a gift card" }).press("Enter");
  const code = page.getByRole("textbox", { name: "Gift card code" });
  await expect(code).toBeFocused();
  await page.keyboard.type("ab12 cd34-9876");
  await page.keyboard.press("Enter");
  const added = page.getByRole("checkbox", { name: "Gift card ending in 9876" });
  await expect(added).toBeChecked();
  await expect(page.getByRole("button", { name: "Add a gift card" })).toBeFocused();
  expect(page.url()).not.toContain("sent");
});

test("nothing moves when a card turns out to have run out", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 700 });
  await page.clock.setFixedTime("2027-02-15T12:00:00Z");
  const tops = () =>
    page
      .locator("[data-slot=choice-card], [data-slot=store-credit-left]")
      .evaluateAll((parts) => parts.map((part) => Math.round(part.getBoundingClientRect().top)));
  await open(page, "Undated", { hydrate: "never" });
  await expect(page.getByText("€50.00 · until Feb 14, 2027")).toBeVisible();
  const before = await tops();
  await open(page, "Undated");
  await expect(page.getByText("€50.00 · Ran out on Feb 14, 2027")).toBeVisible();
  await expect(page.getByRole("checkbox", { name: /4242/ })).toBeDisabled();
  await expect(page.getByRole("checkbox", { name: /1111/ })).toBeEnabled();
  expect(await tops()).toEqual(before);
});
