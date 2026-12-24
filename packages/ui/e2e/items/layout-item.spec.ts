import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/layout-item.fixture");

const box = (page: Page, name: string) =>
  page.getByTestId(name, { exact: true }).evaluate((el) => {
    const { x, y, right, bottom, width, height } = el.getBoundingClientRect();
    return { x, y, right, bottom, width, height };
  });

test.describe("what fills", { tag: "@engines" }, () => {
  test("shares the width of a row and takes its whole height", async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    await open(page);
    const [fill, wide, tall, fixed] = await Promise.all(
      ["fill", "fill width", "fill height", "fixed"].map((name) => box(page, name)),
    );
    if (!fill || !wide || !tall || !fixed) throw new Error("a box is missing");
    expect(fill.width).toBeCloseTo(wide.width, 0);
    expect(fill.width + wide.width + tall.width + fixed.width).toBeCloseTo(700 - 30, 0);
    expect([fill.height, tall.height, fixed.height, fixed.width]).toEqual([200, 200, 30, 90]);
    expect(wide.height).toBeLessThan(40);
  });

  test("shares the height of a column and takes its whole width", async ({ page }) => {
    await page.setViewportSize({ width: 760, height: 800 });
    await open(page);
    const [fill, wide, tall, fixed] = await Promise.all(
      ["fill", "fill width", "fill height", "fixed"].map((name) => box(page, name)),
    );
    if (!fill || !wide || !tall || !fixed) throw new Error("a box is missing");
    expect(fill.height).toBeCloseTo(tall.height, 0);
    expect(fill.height + wide.height + tall.height + fixed.height).toBeCloseTo(200 - 30, 0);
    expect([fill.width, wide.width, fixed.width, fixed.height]).toEqual([700, 700, 90, 30]);
    // The parent centres what doesn't fill the width.
    expect(tall.x + tall.width / 2).toBeCloseTo(fill.x + 350, 0);
  });

  test("goes by its parent's direction where it is a Stack itself, and by its share", async ({
    page,
  }) => {
    await open(page);
    expect((await box(page, "stack fills")).width).toBeCloseTo(200, 0);
    expect((await box(page, "stack fills twice")).width).toBeCloseTo(400, 0);
    expect((await box(page, "inner fills")).width).toBeCloseTo(200, 0);
  });

  test("is as large as what is around it where that is no Stack", async ({ page }) => {
    await open(page);
    expect(await box(page, "deep")).toMatchObject({ width: 300, height: 50 });
  });

  test("keeps to its least and its most, across and down", async ({ page }) => {
    await open(page);
    expect((await box(page, "at most")).width).toBe(100);
    expect((await box(page, "at least")).width).toBe(300);
    expect((await box(page, "at most tall")).height).toBe(20);
    expect((await box(page, "at least tall")).height).toBe(80);
  });
});

test("two halves and a gap fit", async ({ page }) => {
  await open(page);
  expect((await box(page, "half")).width).toBe(290);
});

test("an automatic width leaves room for the others", async ({ page }) => {
  await open(page);
  expect((await box(page, "auto")).width).toBe(140);
});

test("a placed component keeps the size it has of its own", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  expect((await box(page, "placed button")).height).toBe(32);
  expect(await box(page, "placed avatar")).toMatchObject({ width: 40, height: 40 });
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`${dir}: a placed child sits at its place and takes no gap`, { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, { dir });
    const row = await box(page, "row");
    expect([row.width, row.height]).toEqual([110, 50]);
    const at = async (place: string) => {
      const { x, right, y, width } = await box(page, `at ${place}`);
      return [dir === "ltr" ? x - row.x : row.right - right, y - row.y, width];
    };
    expect(await at("top-start")).toEqual([2, 2, 10]);
    expect(await at("top")).toEqual([50, 2, 10]);
    expect(await at("top-end")).toEqual([105, -5, 10]);
    expect(await at("start")).toEqual([2, 20, 10]);
    expect(await at("center")).toEqual([50, 20, 10]);
    expect(await at("end")).toEqual([98, 20, 10]);
    expect(await at("bottom-start")).toEqual([2, 38, 10]);
    expect(await at("bottom")).toEqual([2, 38, 106]);
    expect(await at("bottom-end")).toEqual([98, 38, 10]);
  });
}

test("spans columns of a grid, but no more than its parent has", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  expect((await box(page, "spans")).width).toBe(200);
  expect((await box(page, "spans too many")).width).toBe(200);
  expect((await box(page, "spans past the end")).width).toBe(100);
  expect((await box(page, "starts second")).x - (await box(page, "grid")).x).toBe(100);
  const tracks = await page
    .getByTestId("grid")
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  expect(tracks).toBe("100px 100px");
});
