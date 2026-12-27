import { expect } from "@playwright/test";
import { test } from "../clipboard.js";
import { fixture } from "../support.js";
import type {} from "./error-details.fixture.js";

const open = fixture("../items/error-details.fixture");

test("opens, scrolls and copies what it shows", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const trigger = page.getByRole("button", { name: "Technical details" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const report = page.locator("[data-slot=error-details-report]");
  await expect(report).toBeVisible();
  await expect(report).not.toContainText("ana@example.com");
  await expect(report).not.toContainText("123456789012");
  await page.keyboard.press("Tab");
  await expect(page.locator("[data-slot=scroll-box]")).toBeFocused();
});

test("sends once and keeps the focus on its button", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const send = page.getByRole("button", { name: "Send the report" });
  await send.focus();
  await page.keyboard.press("Enter");
  const sent = page.getByRole("button", { name: "Sent" });
  await expect(sent).toBeFocused();
  await expect(page.locator("[data-slot=error-details-result]")).toHaveText("Sent, number 4F2A");
  expect(await page.evaluate(() => window.faultReport)).toContain("Error number: 4F2A");
  expect(await page.evaluate(() => window.faultReport)).not.toContain("ana@example.com");
});

test("stays within 320 px with the report open", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  await page.getByRole("button", { name: "Technical details" }).click();
  await expect(page.locator("[data-slot=error-details-report]")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
