import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/bar-chart.fixture");

for (const width of [320, 1280]) {
  test(`every number and every short name of level bars fits, ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 600 });
    await open(page);
    const plot = await page.locator('[data-slot="bar-chart-plot"]').boundingBox();
    const numbers = page.locator('[data-slot="bar-chart-bar-label"]');
    await expect(numbers).toHaveText(["48,200", "51,900", "100"]);
    const bars = await page.locator('[data-slot="bar-chart-bar"]').all();
    for (const [i, number] of (await numbers.all()).entries()) {
      const box = await number.boundingBox();
      const bar = await bars[i]?.boundingBox();
      // One without room beyond its bar would be pushed back over it.
      expect(box?.x).toBeGreaterThanOrEqual((bar?.x ?? 0) + (bar?.width ?? 0));
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(
        (plot?.x ?? 0) + (plot?.width ?? 0) + 1,
      );
    }
    for (const name of await page.locator('[data-slot="bar-chart-index-text"]').all()) {
      // "Mon" is wider than three digits, and broke into "Mo" and "n".
      expect((await name.boundingBox())?.height).toBeLessThan(25);
    }
  });
}
