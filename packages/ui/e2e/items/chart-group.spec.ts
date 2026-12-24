import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/chart-group.fixture");

const part = (page: Page, chart: string, slot: string) =>
  page.getByRole("figure", { name: chart }).locator(`[data-slot="area-chart-${slot}"]`);
async function box(page: Page, chart: string, slot: string) {
  const found = await part(page, chart, slot).first().boundingBox();
  if (!found) throw new Error(`${chart} has no ${slot}.`);
  return found;
}

for (const width of [320, 1024]) {
  test(`the plots begin and end at the same place, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    await expect
      .poll(async () => (await box(page, "Share", "plot")).x)
      .toBeCloseTo((await box(page, "Visits", "plot")).x, 0);
    const [share, visits] = [await box(page, "Share", "plot"), await box(page, "Visits", "plot")];
    expect(share.x).toBeCloseTo(visits.x, 0);
    expect(share.width).toBeCloseTo(visits.width, 0);
  });
}

test("the guides stand in one line, and the one under the pointer is the stronger", async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await open(page);
  const plot = await box(page, "Visits", "plot");
  await page.mouse.move(plot.x + plot.width * 0.6, plot.y + 40);
  await expect(part(page, "Share", "guide").first()).toBeVisible();
  const [share, visits] = [await box(page, "Share", "guide"), await box(page, "Visits", "guide")];
  expect(share.x).toBeCloseTo(visits.x, 0);
  await expect(part(page, "Visits", "guide").first()).toHaveCSS("opacity", "1");
  await expect(part(page, "Share", "guide").first()).toHaveCSS("opacity", "0.5");
  // Only the chart in use shows its card.
  await expect(page.locator('[data-slot="chart-tooltip"]')).toHaveCount(1);
  await page.mouse.move(2, 890);
  await expect(page.locator('[data-slot="area-chart-guide"]')).toHaveCount(0);
});
