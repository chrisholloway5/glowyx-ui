import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/adjacency-matrix.fixture");

test("a large network scrolls inside itself, and the tooltip follows the cell", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await open(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);

  const figure = page.getByRole("figure", { name: "Calls" });
  await page.keyboard.press("Tab");
  await page.keyboard.press("Control+End");
  const cell = figure.locator('[data-slot="adjacency-matrix-active"]');
  const plot = await figure.locator('[data-slot="adjacency-matrix-plot"]').boundingBox();
  await expect(cell).toBeInViewport({ ratio: 1 });
  const at = await cell.boundingBox();
  if (!plot || !at) throw new Error("Both show.");
  expect(at.x + at.width).toBeLessThanOrEqual(plot.x + plot.width + 1);
  expect(at.y + at.height).toBeLessThanOrEqual(plot.y + plot.height + 1);

  const tooltip = await figure.locator('[data-slot="chart-tooltip"]').boundingBox();
  if (!tooltip) throw new Error("The tooltip shows.");
  expect(tooltip.y + tooltip.height).toBeGreaterThan(at.y - 60);
  expect(tooltip.y).toBeLessThan(at.y + at.height + 60);
});
