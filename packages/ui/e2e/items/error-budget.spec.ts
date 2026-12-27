import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/error-budget.fixture");

test("stands its words and bar above the plot, inside 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  const head = await page.locator("[data-slot=error-budget-head]").boundingBox();
  const plot = await page.locator("[data-slot=error-budget-plot]").boundingBox();
  expect((head?.y ?? 0) + (head?.height ?? 0)).toBeLessThanOrEqual((plot?.y ?? 0) + 1);
  const figure = await page.locator("[data-slot=error-budget]").boundingBox();
  expect(plot?.height ?? 0).toBeGreaterThanOrEqual(100);
  expect((plot?.y ?? 0) + (plot?.height ?? 0)).toBeLessThanOrEqual(
    (figure?.y ?? 0) + (figure?.height ?? 0) + 1,
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
