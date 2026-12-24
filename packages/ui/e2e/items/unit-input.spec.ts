import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/unit-input.fixture");

test("a typed unit is taken when the field is left, and Enter sends it", async ({ page }) => {
  await openPage(page);
  const height = page.getByRole("spinbutton", { name: "Height" });
  await height.click();
  await page.keyboard.type("180cm");
  await page.keyboard.press("Tab");
  await expect(height).toHaveValue("180");
  await expect(page.getByRole("combobox", { name: "Unit" }).first()).toContainText("centimeters");

  await height.fill("5.5 ft");
  await height.press("Enter");
  await expect(page.locator("output")).toHaveText("heightUnit=ft&height=5.5");
});

test("another unit converts the amount, and nothing moves", async ({ page }) => {
  await openPage(page);
  const weight = page.getByRole("spinbutton", { name: "Weight" });
  const unit = page.getByRole("combobox", { name: "Unit" }).last();
  const before = [await weight.boundingBox(), await unit.boundingBox()];
  await unit.click();
  const option = page.getByRole("option", { name: "milligrams" });
  await expect(option).toBeVisible();
  await option.click();
  await expect(weight).toHaveValue("2000000");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  expect([await weight.boundingBox(), await unit.boundingBox()]).toEqual(before);

  // Back to the unit it came from, the amount is what it was.
  await unit.click();
  await page.getByRole("option", { name: "kilograms" }).click();
  await expect(weight).toHaveValue("2");
});

test("the browser holds back what is over the most, and the field gets the focus", async ({
  page,
}) => {
  await openPage(page);
  const weight = page.getByRole("spinbutton", { name: "Weight" });
  await weight.fill("40");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(weight).toBeFocused();
  await expect(page.locator("output")).toBeEmpty();
  // A press on minus keeps the focus where it is.
  await page.getByRole("button", { name: "Decrease" }).click();
  await expect(weight).toBeFocused();
  await expect(weight).toHaveValue("30");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator("output")).toHaveText("heightUnit=m");
});
