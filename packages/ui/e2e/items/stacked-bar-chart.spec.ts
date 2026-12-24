import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/stacked-bar-chart.fixture");

async function boxOf(part: Locator) {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
}

test("a tiny part is seen, and the bar ends where it did", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 1200 });
  await open(page);
  const chart = page.getByRole("figure", { name: "Sums" });
  // In the order of the parts, each with its two rows.
  const bars = await Promise.all(
    (await chart.locator("[data-slot=stacked-bar-chart-bar]").all()).map(boxOf),
  );
  expect(bars).toHaveLength(6);
  expect(Math.min(...bars.map(({ height }) => height))).toBeGreaterThanOrEqual(1.5);
  // Both rows add up to 1,000.
  const columns = [...new Set(bars.map(({ x }) => Math.round(x)))].map((x) =>
    bars.filter((bar) => Math.round(bar.x) === x),
  );
  expect(columns).toHaveLength(2);
  const [one, two] = columns.map((column) => Math.min(...column.map(({ y }) => y)));
  expect(Math.abs((one ?? 0) - (two ?? 0))).toBeLessThanOrEqual(1);
});

test("rows of shares end at 100%", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 1200 });
  await open(page);
  const chart = page.getByRole("figure", { name: "Shares" });
  const plot = await boxOf(chart.locator("[data-slot=stacked-bar-chart-plot]"));
  const bars = await Promise.all(
    (await chart.locator("[data-slot=stacked-bar-chart-bar]").all()).map(boxOf),
  );
  const ends = bars.map(({ right }) => right).sort((a, b) => b - a);
  for (const end of ends.slice(0, 2)) expect(Math.abs(end - plot.right)).toBeLessThanOrEqual(1);
});

for (const width of [320, 700]) {
  test(`the middle of a scale has its zero, ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1200 });
    await open(page);
    const chart = page.getByRole("figure", { name: "Scale" });
    const zero = chart
      .locator("[data-slot=stacked-bar-chart-side-value-label]:visible")
      .filter({ hasText: /^0%$/ });
    await expect(zero).toHaveCount(1);
    const label = await boxOf(zero);
    // Half of the answer in the middle lies on either side of it. Its bars come first.
    const middle = await boxOf(chart.locator("[data-slot=stacked-bar-chart-bar]").first());
    const off = middle.x + middle.width / 2 - label.x - label.width / 2;
    expect(Math.abs(off)).toBeLessThanOrEqual(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test.describe("forced colours", () => {
  test.use({ forcedColors: "active" });
  test("the parts of a scale still differ", async ({ page }) => {
    await open(page);
    const looks = await page
      .getByRole("figure", { name: "Scale" })
      .locator("[data-slot=stacked-bar-chart-bar]")
      .evaluateAll((bars) =>
        bars.map((bar) => {
          const { backgroundColor, backgroundImage } = getComputedStyle(bar);
          return `${backgroundColor} ${backgroundImage}`;
        }),
      );
    expect(new Set(looks).size).toBe(3);
  });
});
