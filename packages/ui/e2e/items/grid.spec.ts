import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/grid.fixture", "body{margin:0}");

const width = (page: Page, name: string) =>
  page.getByTestId(name).evaluate((el) => el.getBoundingClientRect().width);
const columns = (page: Page, name: string) =>
  page
    .getByTestId(name)
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe("at 320 px", () => {
  test.use({ viewport: { width: 320, height: 800 } });

  test("neither a long word nor a wide item widens the page", { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page);
    expect(await overflow(page)).toBe(0);
    expect(await width(page, "equal 1")).toBeCloseTo(100, 1);
    expect(await width(page, "equal 3")).toBeCloseTo(100, 1);
    expect(await width(page, "rest")).toBeCloseTo(210, 1);
    expect(await width(page, "card")).toBeCloseTo(320, 1);
  });
});

test("a span is cut to the columns there are, at each width", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 700, height: 800 });
  await open(page);
  expect(await columns(page, "spans")).toBe(2);
  expect(await width(page, "span 4")).toBe(700);
  await page.setViewportSize({ width: 1100, height: 800 });
  expect(await columns(page, "spans")).toBe(4);
  expect(await width(page, "span 4")).toBe(1100);
  // An item further in isn't cut to this grid's number.
  expect(await width(page, "far span")).toBeCloseTo(545, 1);
  // A grid in a grid counts its own columns, and spans those of the other.
  expect(await width(page, "inner grid")).toBe(825);
  expect(await columns(page, "inner grid")).toBe(2);
  expect(await width(page, "inner span")).toBe(825);
});

test("there are never more columns than the limit, and never one less", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  for (const [window, count] of [
    [1600, 7],
    [1333, 7],
    [1021, 7],
    [500, 4],
  ] as const) {
    await page.setViewportSize({ width: window, height: 800 });
    expect(await columns(page, "limited"), `${window} px`).toBe(count);
  }
});

test("one card alone keeps its width, and equal rows are as high as the highest", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await open(page);
  expect(await width(page, "card")).toBeCloseTo((1000 - 20) / 3, 0);
  expect(await page.getByTestId("low").evaluate((el) => el.getBoundingClientRect().height)).toBe(
    90,
  );
});
