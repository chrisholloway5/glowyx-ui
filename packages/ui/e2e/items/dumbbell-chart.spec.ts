import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/dumbbell-chart.fixture");

const part = (chart: Locator, name: string) =>
  chart.locator(`[data-slot="dumbbell-chart-${name}"]`);

async function boxes(parts: Locator) {
  const found = [];
  for (const one of await parts.all()) {
    const box = await one.boundingBox();
    if (box && box.width > 0.5 && box.height > 0.5) found.push(box);
  }
  return found;
}

test("keeps the numbers off the dots and in the chart, 288px wide", async ({ page }) => {
  await open(page);
  const chart = page.getByRole("figure", { name: "Values" });
  const frame = await chart.boundingBox();
  // A shape fills four fifths of its box. Its own box would have the edge's corners in it.
  const dots = (await boxes(part(chart, "dot"))).map(({ x, y, width, height }) => ({
    x: x + width / 10,
    y: y + height / 10,
    width: width * 0.8,
    height: height * 0.8,
  }));
  const texts = await boxes(part(chart, "value"));
  expect(dots).toHaveLength(8);
  expect(texts.length).toBeGreaterThanOrEqual(4);
  for (const text of texts) {
    expect(text.x).toBeGreaterThanOrEqual(frame?.x ?? 0);
    expect(text.x + text.width).toBeLessThanOrEqual((frame?.x ?? 0) + (frame?.width ?? 0));
    for (const dot of dots) {
      const apart =
        text.x >= dot.x + dot.width ||
        text.x + text.width <= dot.x ||
        text.y >= dot.y + dot.height ||
        text.y + text.height <= dot.y;
      expect(apart, JSON.stringify({ text, dot })).toBe(true);
    }
  }
});

test("shows the first of two equal dots as a ring around the second", async ({ page }) => {
  await open(page);
  const [first, last] = await boxes(
    part(page.getByRole("figure", { name: "Values" }), "dot")
      .nth(4)
      .or(part(page.getByRole("figure", { name: "Values" }), "dot").nth(5)),
  );
  if (!first || !last) throw new Error("A dot has no box");
  expect(first.x).toBeLessThan(last.x - 2);
  expect(first.x + first.width).toBeGreaterThan(last.x + last.width + 2);
});

test("writes each change once, on the line or beside it, and an arrow only with room", async ({
  page,
}) => {
  await open(page);
  for (const name of ["Narrow", "Wide"]) {
    const chart = page.getByRole("figure", { name, exact: true });
    expect(await boxes(part(chart, "gap")), name).toHaveLength(4);
    expect(await boxes(part(chart, "head")), name).toHaveLength(2);
  }
});

test("writes wide names in full, and side by side where their dots are close", async ({ page }) => {
  await open(page);
  const chart = page.getByRole("figure", { name: "Names" });
  const texts = part(chart, "head-text");
  await expect(texts).toHaveCount(2);
  for (const text of await texts.all()) {
    expect(await text.evaluate((one) => one.scrollWidth - one.clientWidth)).toBeLessThanOrEqual(0);
  }
  const [first, last] = await boxes(texts);
  const frame = await chart.boundingBox();
  if (!first || !last || !frame) throw new Error("A part has no box");
  expect(last.x).toBeGreaterThan(first.x + first.width + 10);
  expect(last.x + last.width).toBeLessThanOrEqual(frame.x + frame.width + 0.5);
});

test("puts each name over its dot in the first row, and a legend in a narrow chart", async ({
  page,
}) => {
  await open(page);
  const wide = page.getByRole("figure", { name: "Wide", exact: true });
  await expect(wide.locator('[data-slot="chart-legend"]')).toBeHidden();
  const samples = await boxes(part(wide, "head-label").locator('[data-slot="chart-swatch"]'));
  const dots = await boxes(part(wide, "dot"));
  for (const i of [0, 1]) {
    const [sample, dot] = [samples[i], dots[i]];
    if (!sample || !dot) throw new Error("A part has no box");
    expect(Math.abs(sample.x + sample.width / 2 - dot.x - dot.width / 2)).toBeLessThan(1.5);
  }
  const narrow = page.getByRole("figure", { name: "Narrow" });
  await expect(part(narrow, "heads")).toBeHidden();
  await expect(narrow.locator('[data-slot="chart-legend"]')).toBeVisible();
});
