import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/description-list.fixture");
test.use({ viewport: { width: 1200, height: 900 } });

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
};
const pair = (page: Page, id: string, at: number) =>
  page.locator(`#${id} [data-slot=description-item]`).nth(at);

test("a value stands beside its term only where its own list is wide enough", async ({ page }) => {
  await open(page);
  for (const [id, beside] of [
    ["narrow", false],
    ["wide", true],
  ] as const) {
    const term = await box(pair(page, id, 0).locator("dt"));
    const value = await box(pair(page, id, 0).locator("dd"));
    expect(value.x > term.x, id).toBe(beside);
    expect(value.y > term.y, id).toBe(!beside);
  }
});

test("a word without an end stays in its list", async ({ page }) => {
  await open(page);
  for (const id of ["narrow", "wide", "between"]) {
    const list = page.locator(`#${id} dl`);
    expect(await list.evaluate((el) => el.scrollWidth <= el.clientWidth), id).toBe(true);
  }
  // A long term leaves the amount whole.
  expect((await box(pair(page, "between", 0).locator("dd"))).height).toBeLessThan(30);
});

test("a span takes no more columns than there are", async ({ page }) => {
  await open(page);
  const widths = () =>
    Promise.all(
      [0, 1, 2, 3].map(async (at) => Math.round((await box(pair(page, "columns", at))).width)),
    );
  const setWidth = (width: number) =>
    page.locator("#columns").evaluate((el, width) => {
      (el as HTMLElement).style.width = `${width}px`;
    }, width);
  expect(await widths()).toEqual([312, 1000, 312, 1000]);
  await setWidth(500);
  expect(await widths()).toEqual([234, 500, 234, 500]);
  await setWidth(300);
  expect(await widths()).toEqual([300, 300, 300, 300]);
});

test("a pair with two values is as high as they are", async ({ page }) => {
  await open(page);
  for (const id of ["two-side", "two-between", "two-table"]) {
    const item = await box(pair(page, id, 0));
    const last = await box(pair(page, id, 0).locator("dd").last());
    expect(item.y + item.height - last.y - last.height, id).toBeLessThan(2);
  }
});

test("its pairs stay together beside something higher", async ({ page }) => {
  await open(page);
  const [first, second] = [await box(pair(page, "beside", 0)), await box(pair(page, "beside", 1))];
  expect(second.y - first.y - first.height).toBeLessThan(30);
  expect(first.height).toBeLessThan(80);
});
