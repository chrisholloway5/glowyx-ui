import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/bullet-chart.fixture");

test("fits 320px with forty rows, and its bars keep a width", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  await expect(page.locator("[data-slot=bullet-chart-row]")).toHaveCount(40);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const drawing = await page.locator("[data-slot=bullet-chart-drawing]").first().boundingBox();
  expect(drawing?.width ?? 0).toBeGreaterThanOrEqual(60);
});
