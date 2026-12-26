import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, type Route, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("font-specimen");
test.use({ viewport: { width: 900, height: 900 } });
const engines = { tag: "@engines" };
const body = readFileSync(
  join(import.meta.dirname, "../../../../apps/docs/src/fonts/archivo.woff2"),
);
const answer = (route: Route) => route.fulfill({ contentType: "font/woff2", body });

async function show(page: Page, scene: string) {
  await page.route("**/fonts/**", answer);
  await open(page, scene);
  await expect(page.locator("[data-loading]")).toHaveCount(0);
}
const cell = (page: Page, letter: string) =>
  page.getByRole("gridcell", { name: new RegExp(`^${letter}, U\\+`) });

test("letters that the font lacks are marked, and the others aren't", engines, async ({ page }) => {
  await show(page, "Letters");
  await expect(page.locator("[data-missing]")).toHaveCount(2);
  await expect(cell(page, "漢")).toHaveAccessibleName("漢, U+6F22, not in this font");
  await expect(cell(page, "g")).toHaveAccessibleName("g, U+0067");
  await cell(page, "漢").click();
  await expect(page.getByText("Not in this font")).toBeVisible();
});

test("the arrows go through the letters by row, as many as fit", engines, async ({ page }) => {
  await show(page, "Letters");
  const grid = page.getByRole("grid");
  for (const width of [900, 400]) {
    await page.setViewportSize({ width, height: 900 });
    const columns = await grid.evaluate(
      (el) => getComputedStyle(el).gridTemplateColumns.split(" ").length,
    );
    await cell(page, "A").click();
    await page.keyboard.press("ArrowDown");
    const below = String.fromCharCode(65 + columns);
    await expect(cell(page, below)).toBeFocused();
    const [from, to] = [await cell(page, "A").boundingBox(), await cell(page, below).boundingBox()];
    expect(to?.x).toBeCloseTo(from?.x ?? -1, 0);
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("gridcell", { selected: true })).toBeFocused();
  }
});

test("nothing moves when the font comes", engines, async ({ page }) => {
  const held: Route[] = [];
  await page.route("**/fonts/**", (route) => {
    held.push(route);
  });
  await open(page, "Whole");
  await expect.poll(() => held.length).toBe(1);
  const places = () =>
    page
      .locator("[data-slot=font-specimen-row], [data-slot=font-specimen-section], h2")
      .evaluateAll((all) =>
        all.map((el) => {
          const { top, height } = el.getBoundingClientRect();
          return [Math.round(top), Math.round(height)];
        }),
      );
  await expect(page.locator("[data-loading]").first()).toBeAttached();
  const before = await places();
  await answer(held[0] as Route);
  await expect(page.locator("[data-loading]")).toHaveCount(0);
  expect(await places()).toEqual(before);
  // One file for all nine weights.
  expect(held).toHaveLength(1);
});

test(
  "each size stays on one line on a phone, and the page isn't wider",
  engines,
  async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await show(page, "Sizes");
    const lines = await page.locator("[data-slot=font-specimen-line]").evaluateAll((all) =>
      all.map((el) => {
        const size = Number.parseFloat(getComputedStyle(el).fontSize);
        return [size, el.getBoundingClientRect().height / size];
      }),
    );
    expect(lines.map(([size]) => size)).toEqual([12, 14, 16, 20, 24, 32, 48, 72]);
    for (const [, height] of lines) expect(height).toBeCloseTo(1.3, 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  },
);

test("what is typed shows before the font is there", engines, async ({ page }) => {
  await page.route("**/fonts/**", () => {});
  await open(page, "Tester");
  const field = page.getByRole("textbox", { name: "Try the font" });
  const clear = "rgba(0, 0, 0, 0)";
  await expect(field).toHaveCSS("color", clear);
  await field.focus();
  await expect(field).not.toHaveCSS("color", clear);
  await expect(field).toHaveCSS("background-image", "none");
});

test("a block to type in grows with its text and never scrolls", engines, async ({ page }) => {
  await show(page, "Tester");
  const field = page.getByRole("textbox", { name: "Try the font" });
  const heightOf = () => field.evaluate((el) => [el.clientHeight, el.scrollHeight]);
  const [one = 0] = await heightOf();
  await field.fill("Open\non\nSundays");
  const [three = 0, inside = 0] = await heightOf();
  expect(three).toBeGreaterThan(2.9 * one);
  expect(inside).toBeLessThanOrEqual(three + 1);
  // The weight is drawn by the font's own axis: bold is wider.
  const copy = page.locator("[data-slot=font-tester-copy]");
  await page.getByRole("slider", { name: "Weight" }).focus();
  await page.keyboard.press("End");
  await expect(copy).toHaveCSS("font-weight", "900");
  await expect(page.getByRole("slider", { name: "Weight" })).toHaveAttribute(
    "aria-valuetext",
    "Black 900",
  );
});
