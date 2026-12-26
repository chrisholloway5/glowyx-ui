import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "testimonials-cases", show: "block" };
const story = (n: number) => ({
  href: `/${n}`,
  title: `Planned ${n} launches with one list`,
  customer: `Customer ${n}`,
  about: "Studio, 9 people",
  result: { value: `${n} days`, label: "from a question to a price" },
});

for (const width of [1280, 768]) {
  test(`fills every row for one to nine stories, in the order of the page, at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const count of [1, 2, 3, 4, 5, 6, 9]) {
      const stories = Array.from({ length: count }, (_, at) => story(at + 1));
      await openPiece(page, show, { props: { stories } });
      const boxes = await page.locator("article").evaluateAll((all) =>
        all.map((one) => {
          const { left, top, right, bottom } = one.getBoundingClientRect();
          return { left, top, right, bottom };
        }),
      );
      const left = Math.min(...boxes.map((box) => box.left));
      const right = Math.max(...boxes.map((box) => box.right));
      expect(right - left, `${count}`).toBeGreaterThan(width - 140);
      // On the height of a quarter of each card, cards and gaps reach from edge to edge.
      for (const { top, bottom } of boxes) {
        const line = top + (bottom - top) / 4;
        const row = boxes.filter((box) => box.top <= line && box.bottom >= line);
        const filled = row.reduce((sum, box) => sum + box.right - box.left, 0);
        expect(right - left - filled, `${count}`).toBeLessThanOrEqual(25);
      }
      // Down or on to the end, and never back up.
      const isInOrder = boxes.every((box, at) => {
        const next = boxes[at + 1];
        return !next || next.top >= box.bottom || next.left >= box.right;
      });
      expect(isInOrder, `${count}`).toBe(true);
    }
  });
}
