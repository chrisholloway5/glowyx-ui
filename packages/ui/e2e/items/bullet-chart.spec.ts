import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/bullet-chart.fixture");

test("fits 320px with forty rows, and its bars keep a width", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  await expect(page.locator("[data-slot=bullet-chart-row]")).toHaveCount(40);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const drawing = await page.locator("[data-slot=bullet-chart-drawing]").first().boundingBox();
  expect(drawing?.width ?? 0).toBeGreaterThanOrEqual(60);
});

test("keeps its width in a row that doesn't stretch it", async ({ page }) => {
  await open(page);
  await page.addStyleTag({
    content: "#root { display: flex; flex-direction: column; align-items: center }",
  });
  const figure = await page.locator("[data-slot=bullet-chart]").boundingBox();
  expect(figure?.width ?? 0).toBeGreaterThan(300);
  // A short name stands on one line (the second row; the first has a long one).
  const name = await page.locator("[data-slot=bullet-chart-row-name-text]").nth(1).boundingBox();
  expect(name?.height ?? 0).toBeLessThan(30);
});

test("shows the target and the range in a narrow place, and once in a wide one", async ({
  page,
}) => {
  await open(page);
  const note = page.locator("[data-slot=bullet-chart-note]").nth(1);
  const column = page.locator("[data-slot=bullet-chart-target-text]").nth(1);
  await expect(note).toBeHidden();
  expect((await column.boundingBox())?.width).toBeGreaterThan(10);
  await page.setViewportSize({ width: 320, height: 700 });
  await expect(note).toBeVisible();
  await expect(note).toHaveText("Target 4,000 · Poor");
  expect((await column.boundingBox())?.width).toBeLessThan(2);
});
