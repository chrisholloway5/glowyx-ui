import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("date-tile");
const engines = { tag: "@engines" };

test("lines up in a column, with one day, two or none", engines, async ({ page }) => {
  await open(page, "Column");
  // A tile is as wide "at least": in a font with wide digits, two days take a few pixels more.
  await page.addStyleTag({ content: "body{font-family:Arial,sans-serif}" });
  const boxes = await page.locator("[data-slot=date-tile]").evaluateAll((tiles) =>
    tiles.map((tile) => {
      const { width, height } = tile.getBoundingClientRect();
      return { width: Math.round(width), height: Math.round(height) };
    }),
  );
  expect(boxes).toHaveLength(5);
  expect(new Set(boxes.map((box) => box.height)).size).toBe(1);
  // Two days of one month take no more room than one. Two months need more.
  expect(new Set(boxes.slice(0, 4).map((box) => box.width)).size).toBe(1);
  expect(boxes[4]?.width).toBeGreaterThan(boxes[3]?.width ?? 0);
});

test("is as high in every variant, with a date and without", engines, async ({ page }) => {
  await open(page, "Kinds");
  const rows = await page
    .locator("[data-size-row]")
    .evaluateAll((rows) =>
      rows.map((row) =>
        [...row.querySelectorAll("[data-slot=date-tile]")].map((tile) =>
          Math.round(tile.getBoundingClientRect().height),
        ),
      ),
    );
  expect(rows).toHaveLength(3);
  for (const heights of rows) expect(new Set(heights).size, String(heights)).toBe(1);
});

test("keeps its size beside a long text, and its month whole", engines, async ({ page }) => {
  await open(page, "Row");
  const tile = page.locator("[data-slot=date-tile]");
  const cut = await tile.evaluate(
    (el) =>
      [el, ...el.querySelectorAll<HTMLElement>("[data-slot]:not(.sr-only)")]
        .filter((part) => !part.closest(".sr-only"))
        .filter((part) => part.scrollWidth > part.clientWidth + 1 && part.clientWidth > 1).length,
  );
  expect(cut).toBe(0);
  const wide = (await tile.boundingBox())?.width ?? 0;
  await page.locator("#room").evaluate((el) => {
    el.style.width = "900px";
  });
  expect((await tile.boundingBox())?.width).toBeCloseTo(wide, 0);
});
