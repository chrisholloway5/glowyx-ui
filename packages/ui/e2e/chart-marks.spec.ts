import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "./support.js";

const open = fixture("chart-marks");

test.use({ viewport: { width: 800, height: 900 } });

/** The centre of each element. */
const middles = (marks: Locator) =>
  marks.evaluateAll((els) =>
    els.map((el) => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2 };
    }),
  );

/** Where the line chart's nine rows and its values are on the screen, by its plot and the numbers on its y axis. */
async function scaleOf(root: Locator) {
  const plot = await root.locator("[data-slot=line-chart-plot]").boundingBox();
  if (!plot) throw new Error("not in the page");
  const ticks = await root.locator("[data-slot=line-chart-tick]").allTextContents();
  const lo = Number(ticks.at(0));
  const hi = Number(ticks.at(-1));
  return {
    x: (row: number) => plot.x + (row / 8) * plot.width,
    y: (value: number) => plot.y + ((hi - value) / (hi - lo)) * plot.height,
  };
}

test("a number on the y axis stands level with its gridline", async ({ page }) => {
  await open(page);
  for (const [id, chart, grid] of [
    ["line", "line-chart", "line-chart-grid"],
    ["bars", "bar-chart", "bar-chart-grid-line"],
  ] as const) {
    const root = page.getByTestId(id);
    const labels = await middles(root.locator(`[data-slot=${chart}-tick]`));
    const lines = await middles(root.locator(`[data-slot=${grid}]`));
    expect(labels.length, id).toBeGreaterThan(2);
    expect(lines, id).toHaveLength(labels.length);
    for (const [i, line] of lines.entries())
      expect(Math.abs((labels[i]?.y ?? 0) - line.y), `${id}, tick ${i}`).toBeLessThanOrEqual(1);
  }
});

test("a lone value's point stands on its row and value", async ({ page }) => {
  await open(page);
  const root = page.getByTestId("line");
  const { x, y } = await scaleOf(root);
  const points = await middles(root.locator("[data-slot=line-chart-point]"));
  const alone = [
    [0, 40],
    [2, -20],
    [4, 60],
  ] as const;
  expect(points).toHaveLength(alone.length);
  for (const [i, [row, value]] of alone.entries()) {
    expect(Math.abs((points[i]?.x ?? 0) - x(row)), `row ${row}`).toBeLessThanOrEqual(0.5);
    expect(Math.abs((points[i]?.y ?? 0) - y(value)), `row ${row}`).toBeLessThanOrEqual(0.5);
  }
});

test("the active row's guide and dots stand on its row and values", async ({ page }) => {
  await open(page);
  const root = page.getByTestId("line");
  const { x, y } = await scaleOf(root);
  await root.getByRole("slider").focus();
  // From day 9 to day 8.
  await page.keyboard.press("ArrowLeft");
  const [guide] = await middles(root.locator("[data-slot=line-chart-guide]"));
  expect(Math.abs((guide?.x ?? 0) - x(7))).toBeLessThanOrEqual(0.5);
  const dots = await middles(root.locator("[data-slot=line-chart-dot]"));
  expect(dots).toHaveLength(2);
  for (const [i, value] of [45, 17].entries()) {
    expect(Math.abs((dots[i]?.x ?? 0) - x(7)), `value ${value}`).toBeLessThanOrEqual(0.5);
    expect(Math.abs((dots[i]?.y ?? 0) - y(value)), `value ${value}`).toBeLessThanOrEqual(0.5);
  }
});

/** Whether hiding the gridlines changes anything inside a series' bar. */
async function gridShowsThrough(root: Locator, series: string) {
  const page = root.page();
  await root.scrollIntoViewIfNeeded();
  const bar = root.locator(`[data-series=${series}]`).first();
  const box = await bar.boundingBox();
  if (!box) throw new Error("not in the page");
  const lines = await middles(root.locator("[data-slot=bar-chart-grid-line]"));
  const inside = lines.filter(({ y }) => y > box.y + 4 && y < box.y + box.height - 4);
  expect(inside.length, `gridlines behind ${series}`).toBeGreaterThan(0);
  // Without its borders and round corners.
  const clip = { x: box.x + 3, y: box.y + 3, width: box.width - 6, height: box.height - 6 };
  const before = await page.screenshot({ clip });
  const grid = root.locator("[data-slot=bar-chart-grid]");
  await grid.evaluate((el) => {
    el.style.visibility = "hidden";
  });
  const after = await page.screenshot({ clip });
  await grid.evaluate((el) => {
    el.style.visibility = "";
  });
  return !before.equals(after);
}

for (const dark of [false, true]) {
  test(`no gridline shows through a bar, whatever its fill (${dark ? "dark" : "light"})`, async ({
    page,
  }) => {
    await open(page, { dark });
    const root = page.getByTestId("bars");
    for (const series of ["new", "returning", "refunds"])
      expect(await gridShowsThrough(root, series), series).toBe(false);
  });
}

test.describe("forced colours", () => {
  test.use({ forcedColors: "active" });

  test("no gridline shows through a bar, whatever its fill", async ({ page }) => {
    await open(page);
    const root = page.getByTestId("bars");
    for (const series of ["new", "returning", "refunds"])
      expect(await gridShowsThrough(root, series), series).toBe(false);
  });
});
