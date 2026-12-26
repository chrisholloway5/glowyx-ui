import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "numbers-row", show: "block" };
const wide = (count: number) =>
  Array.from({ length: count }, (_, at) => ({
    label: `Number ${at + 1}`,
    value: 1_234_567 + at,
    format: { style: "currency", currency: "EUR", maximumFractionDigits: 0 },
  }));

for (const width of [320, 390, 768, 1024, 1280]) {
  test(`no number leaves its place at ${width} px, whatever its length`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const count of [2, 3, 4, 5]) {
      await openPiece(page, show, { props: { figures: wide(count) } });
      const boxes = await page.locator("dl > div").evaluateAll((all) =>
        all.map((one) => {
          const amount = one.querySelector("dd") as HTMLElement;
          const range = document.createRange();
          range.selectNodeContents(amount.querySelector("bdi") as HTMLElement);
          return {
            over: range.getBoundingClientRect().right - one.getBoundingClientRect().right,
            lines:
              amount.getBoundingClientRect().height /
              Number.parseFloat(getComputedStyle(amount).fontSize),
          };
        }),
      );
      for (const { over, lines } of boxes) {
        expect(over).toBeLessThanOrEqual(1);
        expect(lines).toBeLessThan(1.6);
      }
    }
  });
}

test("four take less than half of a phone's window", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPiece(page, show);
  const list = await page.locator("dl").boundingBox();
  expect(list?.height ?? 999).toBeLessThan(422);
});
