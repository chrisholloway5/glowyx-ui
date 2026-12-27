import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/missing-data-chart.fixture");

test("draws a single hole big enough to see, and walks the columns by arrows", async ({ page }) => {
  await open(page);
  const hole = page.locator('[data-column="a"] [data-slot="missing-data-chart-holes"]').first();
  const box = await hole.boundingBox();
  expect(box?.height).toBeGreaterThan(0.8);
  expect(box?.width).toBeGreaterThan(10);
  await page.getByRole("button", { name: /^One hole/ }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("button", { name: /^Half/ })).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: /^Half/ })).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
