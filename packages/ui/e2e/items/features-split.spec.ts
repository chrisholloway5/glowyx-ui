import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "features-split", show: "block" };

/** The boxes of the words and of the picture, which comes after them in the page. */
const boxes = (page: Page) =>
  page.locator("section h2").evaluate((title) => {
    const words = title.parentElement as HTMLElement;
    const box = (element: Element) => {
      const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
      return { left, right, top, bottom, width, height };
    };
    return { words: box(words), picture: box(words.nextElementSibling as Element) };
  });

for (const side of ["start", "end"] as const)
  test(`has the picture at its ${side}, and on a phone below the words`, async ({ page }) => {
    for (const dir of [undefined, "rtl"] as const) {
      await page.setViewportSize({ width: 1280, height: 800 });
      await openPiece(page, show, { dir, props: { side } });
      const wide = await boxes(page);
      if ((side === "start") === !dir) {
        expect(wide.picture.right).toBeLessThan(wide.words.left);
      } else {
        expect(wide.picture.left).toBeGreaterThan(wide.words.right);
      }
      await page.setViewportSize({ width: 390, height: 800 });
      const { words, picture } = await boxes(page);
      expect(picture.top).toBeGreaterThan(words.bottom);
      const drawing = await page
        .locator("section [data-slot^=sample-scenes]")
        .first()
        .boundingBox();
      expect((drawing?.width ?? 0) / (drawing?.height ?? 1)).toBeCloseTo(4 / 3, 1);
    }
  });

test("never makes the page scroll sideways by its light", { tag: "@engines" }, async ({ page }) => {
  for (const side of ["start", "end"] as const) {
    await openPiece(page, show, { props: { side } });
    for (const width of [320, 700, 1024, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      const wider = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(wider, `${side} at ${width}`).toBe(0);
    }
  }
});

test("keeps the picture in sight beside words that are longer", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  const points = Array.from({ length: 16 }, (_, at) => ({
    start: `Point number ${at + 1}`,
    text: "with a sentence that goes on over more than one line, as they do.",
  }));
  await openPiece(page, show, { props: { points } });
  const before = await boxes(page);
  expect(before.words.height).toBeGreaterThan(before.picture.height + 300);
  // Beside the first words, and not in the middle of all.
  expect(Math.abs(before.picture.top - before.words.top)).toBeLessThanOrEqual(1);
  await page.evaluate((top) => scrollTo(0, top), before.words.top + 200);
  await expect.poll(async () => Math.round((await boxes(page)).picture.top)).toBe(32);
});
