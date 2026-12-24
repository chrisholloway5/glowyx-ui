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
