import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/mirror-bar-chart.fixture");

async function boxOf(part: Locator) {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
}

for (const width of [320, 900]) {
  for (const label of ["Middle", "Start"]) {
    test(`both sides have one scale, ${label}, ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page);
      const chart = page.getByRole("figure", { name: label });
      // The last row has 300 on each side.
      const lastOf = (side: number) =>
        boxOf(
          chart
            .locator("[data-slot=mirror-bar-chart-half]")
            .filter({ has: page.locator("[data-slot=mirror-bar-chart-bar]") })
            .nth(side)
            .locator("[data-slot=mirror-bar-chart-bar]")
            .last(),
        );
      const [women, men] = [await lastOf(0), await lastOf(1)];
      // The seam of a pixel at zero is on one side only.
      expect(Math.abs(women.width - men.width)).toBeLessThanOrEqual(2);
      expect(women.right).toBeLessThanOrEqual(men.x + 1);

      // Zero always has its number, and the same ones stand to both sides of it.
      const [before = [], after = []] = await chart
        .locator("[data-slot=mirror-bar-chart-axis-side]")
        .evaluateAll((halves) =>
          halves.map((half) =>
            [...half.querySelectorAll<HTMLElement>("[data-label]")]
              .filter((item) => item.checkVisibility({ visibilityProperty: true }))
              .map((item) => item.textContent),
          ),
        );
      expect(before.at(-1)).toBe("0");
      expect(before.length).toBeGreaterThan(1);
      expect(after).toEqual(before);

      // The number of a side without anything stands on that side.
      const numbers = chart.locator("[data-slot=mirror-bar-chart-bar-label]");
      const zero = await boxOf(numbers.filter({ hasText: /^0$/ }));
      expect(zero.right).toBeLessThanOrEqual(men.x + 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  }
}

test("a narrow chart has its names above the bars", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page);
  const chart = page.getByRole("figure", { name: "Middle" });
  const name = await boxOf(chart.locator("[data-slot=mirror-bar-chart-name]").last());
  const bar = await boxOf(chart.locator("[data-slot=mirror-bar-chart-bar]").last());
  expect(name.bottom).toBeLessThanOrEqual(bar.y + 1);

  await page.setViewportSize({ width: 900, height: 900 });
  await expect
    .poll(async () => {
      const [wide, beside] = await Promise.all([
        boxOf(chart.locator("[data-slot=mirror-bar-chart-name]").last()),
        boxOf(chart.locator("[data-slot=mirror-bar-chart-bar]").last()),
      ]);
      return (
        wide.right <= beside.x + 1 &&
        Math.abs(wide.y + wide.height / 2 - beside.y - beside.height / 2) < 1.5
      );
    })
    .toBe(true);
});
