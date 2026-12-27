import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/config-matrix.fixture");

test("copies from a cell's menu with the keyboard, and asks for a protected place", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const button = page.getByRole("button", {
    name: "Copy TIMEOUT_SECONDS of Live to another place",
  });
  await button.press("Enter");
  await page.getByRole("menuitem", { name: "Copy to Staging" }).press("Enter");
  await expect(button).toBeFocused();
  const source = page.getByRole("button", { name: "Copy BANNER of Test to another place" });
  await source.press("Enter");
  await page.getByRole("menuitem", { name: "Copy to Live" }).press("Enter");
  await expect(page.getByRole("alertdialog")).toContainText("Live is protected");
  await page.getByRole("button", { name: "Copy", exact: true }).press("Enter");
  await expect(source).toBeFocused();
});

test("needs no sideways scrolling at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page);
  await expect(page.getByRole("table")).toBeVisible();
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(over).toBeLessThanOrEqual(0);
});

test("the head that stays at the top never lies over what has the focus", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 400 });
  await open(page);
  const button = page.getByRole("button", { name: "Copy ROW_9 of Test to another place" });
  await button.evaluate((element) => {
    scrollTo(0, element.getBoundingClientRect().top + scrollY - 8);
    element.focus();
  });
  const head = page.locator("[data-slot=config-matrix-head]");
  await expect(async () => {
    const above = await head.boundingBox();
    const box = await button.boundingBox();
    expect(above?.y).toBeCloseTo(0, 0);
    expect(box?.y).toBeGreaterThanOrEqual((above?.y ?? 0) + (above?.height ?? 0));
  }).toPass({ timeout: 5000 });
});
