import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./refresh-control.fixture.js";

const open = fixture("../items/refresh-control.fixture");

test("loads by keys and keeps the focus", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const refresh = page.getByRole("button", { name: /^Refresh, updated/ });
  await refresh.focus();
  await page.keyboard.press("Enter");
  await expect(refresh).toHaveAttribute("aria-busy", "true");
  await expect(refresh).toBeFocused();
  await expect(page.getByRole("status").filter({ hasText: "Updated" })).toHaveCount(1);
  expect(await page.evaluate(() => window.loads)).toBe(1);
});

test("chooses a rhythm by keys", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const rhythm = page.getByRole("button", { name: "How often: off" });
  await rhythm.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitemradio", { name: "Off" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "How often: every minute" })).toBeFocused();
});

test("has targets of 24 px and stays within 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  for (const button of await page.getByRole("button").all()) {
    const box = await button.boundingBox();
    expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(24);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
