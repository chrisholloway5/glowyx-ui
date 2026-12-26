import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "testimonials-grid", show: "block" };

const words = [
  "One small thing that they would miss.",
  "A number is worth more than praise: how many hours a week, from what to what.",
  "Ask what nearly kept them from trying it. Somebody who reads this has the same doubt right now, and an answer from a colleague counts for more than one from you.",
];
const quotes = (many: number, featured?: number) =>
  Array.from({ length: many }, (_, at) => ({
    id: `quote-${at}`,
    text: words[at % words.length],
    person: { name: "Customer name", role: "Volunteer" },
    featured: at === featured,
  }));

for (const featured of [undefined, 0])
  test(`leaves no hole in its rows and none alone ${featured === 0 ? "with" : "without"} a large one`, async ({
    page,
  }) => {
    for (const many of [1, 2, 3, 4, 5, 6, 7, 8]) {
      await openPiece(page, show, { props: { quotes: quotes(many, featured) } });
      for (const width of [800, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        const rows = await page.locator("section ul").evaluate((list) => {
          const { left, right } = list.getBoundingClientRect();
          const boxes = [...list.children].map((card) => card.getBoundingClientRect());
          const tops = [...new Set(boxes.map((box) => Math.round(box.top)))];
          return tops.map((top) => {
            const row = boxes.filter((box) => Math.round(box.top) === top);
            const ends = Math.abs(Math.max(...row.map((box) => box.right)) - right) < 1;
            const starts = Math.abs(Math.min(...row.map((box) => box.left)) - left) < 1;
            return ends && starts ? row.length : 0;
          });
        });
        // A 0 is a row with a hole in it.
        expect(rows, `${many} at ${width}`).not.toContain(0);
        if (many > 1 && width === 1280) expect(rows, `${many}`).not.toContain(1);
      }
    }
  });

test("has the names of a row in one line, whatever is said above them", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openPiece(page, show);
  const tops = await page
    .locator("section figcaption")
    .evaluateAll((all) => all.map((one) => Math.round(one.getBoundingClientRect().top)));
  // The large one and one beside it, then three.
  expect(new Set(tops.slice(0, 2)).size).toBe(1);
  expect(new Set(tops.slice(2)).size).toBe(1);
});

test("shows three on a phone and all on a wide page", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  const cards = page.locator("section li:visible");
  await expect(cards).toHaveCount(3);
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(cards).toHaveCount(5);
  await expect(page.getByRole("button", { name: "Show 2 more" })).toBeHidden();
  await page.setViewportSize({ width: 390, height: 800 });
  await page.getByRole("button", { name: "Show 2 more" }).click();
  await expect(cards).toHaveCount(5);
  await expect(cards.nth(3)).toBeFocused();
  await expect(cards.nth(3)).toBeInViewport();
});
