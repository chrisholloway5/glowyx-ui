import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/ridgeline-chart.fixture");

async function boxOf(part: Locator) {
  const box = await part.boundingBox();
  if (!box) throw new Error("It has no box");
  return box;
}

test("the rows give the chart its height, unless it has one", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 900 });
  await open(page);
  const plot = (name: string) =>
    boxOf(page.getByRole("figure", { name }).locator("[data-slot=ridgeline-chart-plot]"));
  // 2rem for each row, and room for the first curve.
  expect((await plot("Four")).height).toBeCloseTo((3 + 1.6) * 32, 0);
  expect((await plot("Forty")).height).toBeCloseTo((39 + 1.6) * 32, 0);
  expect((await boxOf(page.getByRole("figure", { name: "Held" }))).height).toBeCloseTo(320, 0);
});

test("the pointer means the row whose base line is next below it", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 900 });
  await open(page);
  const chart = page.getByRole("figure", { name: "Four" });
  const view = await boxOf(chart.locator("[data-slot=ridgeline-chart-view]"));
  const title = chart.locator("[data-slot=chart-tooltip-title]");
  const names = chart.locator("[data-slot=ridgeline-chart-name]");
  for (const row of [1, 2]) {
    const name = await boxOf(names.nth(row));
    // A name stands on its base line.
    const base = name.y + name.height;
    const x = view.x + view.width / 2;
    await page.mouse.move(x, base - 4);
    await expect(title).toHaveText(`Month ${row + 1}`);
    await page.mouse.move(x, base + 4);
    await expect(title).toHaveText(`Month ${row + 2}`);
  }
});

test("a place below zero keeps its sign in a right-to-left page", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 900 });
  await open(page);
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  const chart = page.getByRole("figure", { name: "Frost" });
  await chart.getByRole("slider").focus();
  const label = chart.locator("[data-slot=chart-tooltip-label]");
  await expect(label).toHaveText(/^-[\d.]+ to/);
  const [sign, digit] = await label.evaluate((node) =>
    [0, 1].map((at) => {
      const range = document.createRange();
      range.setStart(node.firstChild as Text, at);
      range.setEnd(node.firstChild as Text, at + 1);
      return range.getBoundingClientRect().left;
    }),
  );
  expect(sign).toBeLessThan(digit as number);
});
