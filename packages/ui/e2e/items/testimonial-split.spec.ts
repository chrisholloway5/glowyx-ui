import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const tag = "@engines";
const open = (page: Page, props: Readonly<Record<string, unknown>> = {}, dir?: "rtl") =>
  openPiece(page, { id: "testimonial-split", show: "block" }, { props, ...(dir && { dir }) });

const boxOf = async (page: Page, part: string) => {
  const box = await page.locator(part).first().boundingBox();
  if (!box) throw new Error(`${part} isn't there`);
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
};

const results = ["1,250.50 h", "WWW 100 %", "−88 of 99"].map((value) => ({
  value,
  label: `What ${value} is`,
  basis: "First six months of 2026, by their own count",
}));

test("a long figure stays on its line and in its place", { tag }, async ({ page }) => {
  for (const props of [{ results }, { results, picture: null }, { results: results.slice(1) }]) {
    await open(page, props);
    for (const width of [220, 320, 390, 680, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const wrong = await page.locator("dd > bdi").evaluateAll((figures) =>
        figures.flatMap((figure) => {
          const range = document.createRange();
          range.selectNodeContents(figure);
          const words = range.getBoundingClientRect();
          const place = figure.parentElement?.getBoundingClientRect();
          const isIn = place && words.width <= place.width + 0.5;
          return isIn && range.getClientRects().length === 1 ? [] : [figure.textContent];
        }),
      );
      expect(wrong, `at ${width} px`).toEqual([]);
      const sizes = await page
        .locator("dd > bdi")
        .evaluateAll((figures) =>
          figures.map((figure) => Number.parseFloat(getComputedStyle(figure).fontSize)),
        );
      // Equal columns differ by a 64th of a pixel, and so do the sizes a little.
      expect(Math.max(...sizes) - Math.min(...sizes), `sizes at ${width} px`).toBeLessThan(0.1);
    }
  }
});

test("the picture changes sides and shape, and lies over nothing", { tag }, async ({ page }) => {
  for (const [side, dir] of [
    ["start", undefined],
    ["end", undefined],
    ["start", "rtl"],
  ] as const) {
    await open(page, { side, results }, dir);
    for (const [width, ratio] of [
      [390, 3 / 2],
      [768, 1],
      [1280, 4 / 5],
    ] as const) {
      await page.setViewportSize({ width, height: 900 });
      const picture = await boxOf(page, "[data-slot=person-media]");
      const words = await boxOf(page, "blockquote");
      const list = await boxOf(page, "dl");
      expect(picture.width / picture.height).toBeCloseTo(ratio, 1);
      if (width === 390) {
        expect(picture.bottom).toBeLessThan(words.y);
        continue;
      }
      const isFirst = (side === "start") !== (dir === "rtl");
      if (isFirst) expect(picture.right).toBeLessThan(words.x);
      else expect(words.right).toBeLessThan(picture.x);
      // On a tablet the results have the whole width, and on a wide page they stand beside it.
      if (width === 768) expect(list.y).toBeGreaterThan(picture.bottom);
      else expect(isFirst ? list.x - picture.right : picture.x - list.right).toBeGreaterThan(16);
    }
  }
});
