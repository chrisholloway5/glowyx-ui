import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/heatmap.fixture");

const chart = (page: Page, label: string) => page.getByRole("figure", { name: label });
const cells = (page: Page, label: string) =>
  chart(page, label).locator('[data-slot="heatmap-cell"]');
const tooltip = (page: Page) => page.locator('[data-slot="chart-tooltip"]');
const middle = (box: { x: number; width: number } | null) => (box ? box.x + box.width / 2 : 0);

for (const dir of ["ltr", "rtl"] as const) {
  test(`the tooltip stands at the cell under the pointer, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await open(page, { dir });
    const cell = cells(page, "Hours").nth(24 + 12);
    await cell.hover();
    await expect(tooltip(page)).toContainText("Tuesday");
    await expect(tooltip(page)).toContainText("12:00");
    const [mark, card] = [await cell.boundingBox(), await tooltip(page).boundingBox()];
    expect(Math.abs(middle(mark) - middle(card))).toBeLessThan(2);
  });

  test(`the keys scroll the cells inside the chart on a phone, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await open(page, { dir });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await page.getByRole("slider", { name: "Hours" }).focus();
    await page.keyboard.press("End");
    await expect(tooltip(page)).toContainText("23:00");
    const last = cells(page, "Hours").nth(23);
    await expect(last).toBeInViewport({ ratio: 0.95 });
    // The names stay, and the tooltip has followed the scroll.
    await expect(chart(page, "Hours").getByText("Monday").first()).toBeInViewport();
    const [mark, plot] = [
      await last.boundingBox(),
      await chart(page, "Hours").locator('[data-slot="heatmap-plot"]').boundingBox(),
    ];
    expect(mark?.x).toBeGreaterThanOrEqual((plot?.x ?? 0) - 1);
    const card = await tooltip(page).boundingBox();
    expect((card?.x ?? 0) + (card?.width ?? 0)).toBeGreaterThan(mark?.x ?? 0);
    expect(card?.x).toBeLessThan((mark?.x ?? 0) + (mark?.width ?? 0));
  });
}

test("three columns in a wide place don't become three huge squares", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await open(page);
  const box = await cells(page, "Three columns").first().boundingBox();
  expect(box?.width).toBeGreaterThan(38);
  expect(box?.width).toBeLessThan(60);
});

test("a few columns keep all their names on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  for (const name of ["Projects", "Members", "Billing", "Reports", "Settings"]) {
    // In the drawing: the table for screen readers has them too.
    const label = chart(page, "Names").locator("[data-name]", { hasText: name });
    await expect(label).toHaveCount(1);
    await expect(label).not.toHaveCSS("visibility", "hidden");
    const box = await label.boundingBox();
    // Lying, not upright.
    expect(box?.width).toBeGreaterThan(box?.height ?? 0);
  }
});

test("a sign stays before its number in a right-to-left page", async ({ page }) => {
  await open(page, { dir: "rtl" });
  // Where each letter is drawn, from left to right.
  const drawn = (slot: string) =>
    chart(page, "Change")
      .locator(`[data-slot="heatmap-${slot}"]`)
      .first()
      .evaluate((el) => {
        const text = el.firstChild as Text;
        const letters = Array.from(text.data, (letter, i) => {
          const range = document.createRange();
          range.setStart(text, i);
          range.setEnd(text, i + 1);
          return { letter, left: range.getBoundingClientRect().left };
        });
        letters.sort((a, b) => a.left - b.left);
        return letters.map(({ letter }) => letter).join("");
      });
  expect(await drawn("value")).toBe("-16%");
  expect(await drawn("total")).toBe("+2%");
});

test("the cells fill their columns under upright names, with and without their numbers", async ({
  page,
}) => {
  await page.setViewportSize({ width: 200, height: 700 });
  await open(page);
  const seen: string[] = [];
  for (const width of [200, 240, 280, 320, 360, 400]) {
    await page.setViewportSize({ width, height: 700 });
    const { apart, state } = await chart(page, "Long names").evaluate((figure) => {
      const part = (name: string) =>
        figure.querySelector(`[data-slot="heatmap-${name}"]`) as Element;
      const cell = part("cell").getBoundingClientRect();
      // It is as wide as all four columns, with three gaps of 2 pixels.
      const column = (part("row").getBoundingClientRect().width - 6) / 4;
      const isUpright = getComputedStyle(part("column-name")).writingMode === "vertical-rl";
      return {
        apart: Math.abs(cell.width - column),
        state: `${isUpright ? "upright" : "level"}, ${part("value").checkVisibility() ? "numbers" : "none"}`,
      };
    });
    expect(apart, `at ${width} pixels: ${state}`).toBeLessThan(1);
    seen.push(state);
  }
  // Both at once is what this is about.
  expect(seen).toContain("upright, numbers");
});

test("an upright name shows whole letters, also below the line", async ({ page }) => {
  await page.setViewportSize({ width: 240, height: 700 });
  await open(page);
  const names = await chart(page, "Long names")
    .locator('[data-slot="heatmap-column-name"]:not([data-hidden])')
    .evaluateAll((all) =>
      all.map((name) => {
        const letters = (name.firstElementChild as Element).getBoundingClientRect();
        const box = name.getBoundingClientRect();
        return {
          mode: getComputedStyle(name).writingMode,
          // The left side is under the letters: they run from the bottom to the top. A hair more is rounding.
          isCut: Math.max(box.left - letters.left, letters.right - box.right) > 0.5,
        };
      }),
    );
  expect(names).toEqual(Array(4).fill({ mode: "vertical-rl", isCut: false }));
});
