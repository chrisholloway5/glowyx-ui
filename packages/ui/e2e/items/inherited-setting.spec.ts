import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./inherited-setting.fixture.js";

const open = fixture("../items/inherited-setting.fixture");

test("moves the focus between the button and the control from the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "Set our own" }).press("Enter");
  const control = page.getByRole("switch", { name: "Mail" });
  await expect(control).toBeFocused();
  await expect(control).not.toBeChecked();
  await page.getByRole("button", { name: /^Back to/ }).press("Enter");
  await expect(page.getByRole("button", { name: "Set our own" })).toBeFocused();
});

test("does not go on into the control while the key is held", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Set our own" }).focus();
  await page.keyboard.down("Enter");
  const control = page.getByRole("switch", { name: "Mail" });
  await expect(control).toBeFocused();
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(control).not.toBeChecked();
});
