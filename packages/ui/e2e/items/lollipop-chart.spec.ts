import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/lollipop-chart.fixture");

test("fits long numbers into the dots, in a chart 288px wide", async ({ page }) => {
  await open(page);
  const chart = page.getByRole("figure", { name: "Inside" });
  const frame = await chart.boundingBox();
  const names = page.locator('[data-slot="lollipop-chart-index-axis"]').nth(1);
  const axis = await names.boundingBox();
  const dots = chart.locator('[data-slot="lollipop-chart-dot"]');
  await expect(dots).toHaveCount(3);
  for (const dot of await dots.all()) {
    const box = await dot.boundingBox();
    const text = await dot.locator("bdi").boundingBox();
    if (!box || !text || !frame || !axis) throw new Error("A part has no box");
    expect(text.x).toBeGreaterThanOrEqual(box.x + 4);
    expect(text.x + text.width).toBeLessThanOrEqual(box.x + box.width - 4);
    // Off the names, and in the chart.
    expect(box.x).toBeGreaterThanOrEqual(axis.x + axis.width - 9);
    expect(box.x + box.width).toBeLessThanOrEqual(frame.x + frame.width);
  }
});

test("keeps the numbers beside the dots in the chart, or leaves them out", async ({ page }) => {
  await open(page);
  for (const name of ["Beside", "Upright"]) {
    const chart = page.getByRole("figure", { name });
    const frame = await chart.boundingBox();
    const texts = [];
    for (const value of await chart.locator('[data-slot="lollipop-chart-value"]').all()) {
      const box = await value.boundingBox();
      if (!box || !frame) throw new Error("A part has no box");
      if (box.width === 0) continue;
      texts.push(box);
      expect(box.x).toBeGreaterThanOrEqual(frame.x);
      expect(box.x + box.width).toBeLessThanOrEqual(frame.x + frame.width);
    }
    expect(texts.length, name).toBeGreaterThanOrEqual(2);
  }
});

test("ends each stem at the edge of its dot", async ({ page }) => {
  await open(page);
  const chart = page.getByRole("figure", { name: "Beside" });
  const stems = await chart.locator('[data-slot="lollipop-chart-stem"]').all();
  const dots = await chart.locator('[data-slot="lollipop-chart-dot"]').all();
  for (const [i, stem] of stems.entries()) {
    const line = await stem.boundingBox();
    const dot = await dots[i]?.boundingBox();
    if (!line || !dot) throw new Error("A part has no box");
    const back = i === 2;
    const off = back ? line.x - (dot.x + dot.width) : dot.x - (line.x + line.width);
    expect(Math.abs(off)).toBeLessThan(1);
  }
});
