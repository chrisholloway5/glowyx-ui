import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/scroll-range.fixture");
test.use({ viewport: { width: 800, height: 600 } });

const placeOf = (page: Page, name: string, axis?: "x" | "y") =>
  page.evaluate(([name, axis]) => window.placeOf(name, axis), [name, axis] as const);

test("a box that only scrolls sideways isn't the one that scrolls down", async ({ page }) => {
  await open(page);
  expect((await placeOf(page, "still")).scroller).toBeNull();
  expect((await placeOf(page, "still", "x")).scroller).toBe("row");
  expect((await placeOf(page, "still-in-box")).scroller).toBe("box");
});

test("an element's own transform doesn't change its place", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() => {
    scrollTo(0, 250);
    document.getElementById("box")?.scrollTo(0, 200);
  });
  const { progress } = await placeOf(page, "still");
  expect(progress).toBeGreaterThan(0.3);
  expect(progress).toBeLessThan(0.7);
  for (const name of ["moved", "nudged", "inside"]) {
    expect((await placeOf(page, name)).progress, name).toBeCloseTo(progress, 2);
  }
  const inBox = (await placeOf(page, "still-in-box")).progress;
  expect(inBox).toBeCloseTo(0.4, 1);
  expect((await placeOf(page, "moved-in-box")).progress).toBeCloseTo(inBox, 2);
});

test("a box that is drawn smaller gives the numbers of its full size", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() => {
    for (const id of ["box", "small"]) document.getElementById(id)?.scrollTo(0, 200);
  });
  const { progress } = await placeOf(page, "still-in-box");
  for (const name of ["still-in-small", "moved-in-small"]) {
    expect((await placeOf(page, name)).progress, name).toBeCloseTo(progress, 2);
  }
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`sideways, ${dir}`, { tag: "@engines" }, async ({ page }) => {
    await open(page, { dir });
    const progress = async (left: number) => {
      await page
        .locator("#row")
        .evaluate((el, left) => el.scrollTo(left, 0), dir === "rtl" ? -left : left);
      return (await placeOf(page, "nudged", "x")).progress;
    };
    // It begins at 400px in a view that is as wide as the row.
    const width = await page.locator("#row").evaluate((el) => el.clientWidth);
    expect(await progress(0)).toBeCloseTo((width - 400) / (width + 200), 2);
    expect(await progress(500)).toBeCloseTo((width + 100) / (width + 200), 2);
    expect(await progress(700)).toBe(1);
  });
}
