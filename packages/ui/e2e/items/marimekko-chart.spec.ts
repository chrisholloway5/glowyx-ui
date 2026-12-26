import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/marimekko-chart.fixture");

const chart = (page: Page) => page.getByRole("figure", { name: "Market" });
const tiles = (page: Page) =>
  chart(page)
    .locator('[data-slot="marimekko-chart-tile"]')
    .evaluateAll((all) =>
      all.map((el) => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return { x, y, width, height, series: (el as HTMLElement).dataset.series };
      }),
    );

for (const [width, turned] of [
  [1000, false],
  [360, true],
] as const) {
  test(`the columns ${turned ? "lie as rows" : "stand"} at ${width}px, and keep their areas`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    const [first, second, , laptops] = await tiles(page);
    if (!first || !second || !laptops) throw new Error("There are eight parts.");
    if (turned) {
      expect(second.x).toBeCloseTo(first.x + first.width, 0);
      expect(laptops.y).toBeCloseTo(first.y + first.height, 0);
    } else {
      expect(second.y + second.height).toBeCloseTo(first.y, 0);
      expect(laptops.x).toBeCloseTo(first.x + first.width, 0);
    }
    const area = ({ width: w, height: h }: { width: number; height: number }) => w * h;
    expect(area(laptops) / area(first)).toBeCloseTo(3, 1);

    // The arrows go as it looks.
    await page.keyboard.press("Tab");
    await page.keyboard.press(turned ? "ArrowDown" : "ArrowRight");
    await expect(chart(page).getByRole("slider")).toHaveAttribute(
      "aria-valuetext",
      /^Laptops, .*; Alder: 75% of Laptops/,
    );
    const outline = await chart(page).locator('[data-slot="marimekko-chart-active"]').boundingBox();
    expect(outline?.x).toBeCloseTo(laptops.x, 0);
    expect(outline?.height).toBeCloseTo(laptops.height, 0);
  });
}

test("the part under the pointer is the one that shows", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page);
  const birch = (await tiles(page))[1];
  if (!birch) throw new Error("There are eight parts.");
  await page.mouse.move(birch.x + birch.width / 2, birch.y + birch.height / 2);
  const tooltip = chart(page).locator('[data-slot="chart-tooltip"]');
  await expect(tooltip).toContainText("Birch");
  const box = await tooltip.boundingBox();
  if (!box) throw new Error("The tooltip shows.");
  expect(Math.abs(box.x + box.width / 2 - (birch.x + birch.width / 2))).toBeLessThan(2 * box.width);
});

test("a height of its own holds the names as well", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page);
  const figure = page.getByRole("figure", { name: "Low" });
  expect((await figure.boundingBox())?.height).toBe(192);
  const tick = await figure.getByText("0%", { exact: true }).first().boundingBox();
  const box = await figure.boundingBox();
  if (!tick || !box) throw new Error("Both show.");
  expect(tick.y + tick.height).toBeLessThanOrEqual(box.y + box.height + 1);
});
