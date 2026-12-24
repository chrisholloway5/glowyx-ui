import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/chart-scale-legend.fixture");
const names = ["counts", "long", "seven", "tenths", "open"];

/** The numbers and the steps of a legend, from left to right, from its card's left edge. */
const measure = (page: Page, name: string) =>
  page.getByTestId(name).evaluate((card) => {
    const from = card.getBoundingClientRect().left;
    const boxes = (part: string) =>
      [...card.querySelectorAll<HTMLElement>(`[data-slot=legend-${part}]`)]
        .map((el) => {
          const { left, right, width } = el.getBoundingClientRect();
          return { text: el.textContent, left: left - from, right: right - from, width };
        })
        .filter(({ width }) => width > 0)
        .sort((a, b) => a.left - b.left);
    return { numbers: boxes("number"), steps: boxes("step") };
  });

for (const dir of ["ltr", "rtl"] as const) {
  test(`its numbers never touch, and stay in the card, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    for (const width of [120, 180, 240, 500]) {
      for (const name of names) {
        const { numbers, steps } = await measure(page, `${name}-${width}`);
        const where = `${name} ${width}`;
        expect(steps[0]?.left, where).toBeGreaterThanOrEqual(-0.5);
        expect(steps.at(-1)?.right, where).toBeLessThanOrEqual(width + 0.5);
        numbers.forEach((number, i) => {
          expect(number.left, `${where} ${number.text}`).toBeGreaterThanOrEqual(-0.5);
          expect(number.right, `${where} ${number.text}`).toBeLessThanOrEqual(width + 0.5);
          const before = numbers[i - 1];
          if (before)
            expect(number.left - before.right, `${where} ${number.text}`).toBeGreaterThan(2);
        });
      }
    }
  });
}

test("stands each number under its border, from the right in a right-to-left page", async ({
  page,
}) => {
  await open(page, { dir: "rtl" });
  const { numbers, steps } = await measure(page, "counts-500");
  expect(numbers.map(({ text }) => text)).toEqual(["100", "80", "60", "40", "20", "0"]);
  for (let i = 1; i < steps.length; i++) {
    const number = numbers[i];
    const middle = ((number?.left ?? 0) + (number?.right ?? 0)) / 2;
    expect(Math.abs(middle - (steps[i]?.left ?? 0))).toBeLessThan(2);
  }
});
