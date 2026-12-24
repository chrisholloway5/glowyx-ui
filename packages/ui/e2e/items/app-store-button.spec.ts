import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/app-store-button.fixture");

test("a wide window with a mouse has the code, a narrow one the link", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 700 });
  await open(page);
  const button = page.getByRole("button", { name: "Get it for Android" });
  const size = await button.boundingBox();
  await button.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Get it for Android" });
  await expect(dialog.getByRole("link", { name: "Open the page here" })).toBeFocused();
  const code = await dialog.getByTestId("code").boundingBox();
  expect(code?.width).toBeGreaterThan(140);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(button).toBeFocused();

  // One takes the place of the other without a jump.
  await page.setViewportSize({ width: 390, height: 700 });
  const link = page.getByRole("link", { name: "Get it for Android" });
  await expect(link).toBeVisible();
  const { width, height } = (await link.boundingBox()) ?? {};
  expect({ width, height }).toEqual({ width: size?.width, height: size?.height });
});

test("buttons in a row are as wide as each other", async ({ page }) => {
  await open(page);
  const widths = await page
    .locator("[data-slot=app-store-buttons] > *")
    .evaluateAll((all) => all.map((each) => Math.round(each.getBoundingClientRect().width)));
  expect(new Set(widths).size).toBe(1);
  expect(widths[0]).toBe(208);
});
