import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/range-area-chart.fixture");

test("a long value in the tooltip leaves the name whole on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page);
  for (const name of ["Weight", "Revenue", "Difference"]) {
    await page.getByRole("slider", { name }).focus();
    await page.keyboard.press("End");
    const labels = page.locator('[data-slot="chart-tooltip-label"]');
    await expect(labels.first()).toBeVisible();
    for (const label of await labels.all()) {
      const text = await label.textContent();
      // One line is 16px high. The names broke into single letters.
      expect((await label.boundingBox())?.height, `${name}: ${text}`).toBeLessThan(20);
    }
    const card = await page.locator('[data-slot="chart-tooltip"]').boundingBox();
    for (const value of await page.locator('[data-slot="chart-tooltip-value"]').all()) {
      const box = await value.boundingBox();
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(
        (card?.x ?? 0) + (card?.width ?? 0),
      );
    }
    await page.keyboard.press("Escape");
  }
});
