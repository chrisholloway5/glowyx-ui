import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/range-bar-chart.fixture");

/** Where the plot, the bars and their two texts are, from left to right. */
const measure = (page: Page) =>
  page.evaluate(() => {
    const boxes = (slot: string) =>
      [...document.querySelectorAll(`[data-slot=range-bar-chart-${slot}]`)].map((element) => {
        const { left, right } = element.getBoundingClientRect();
        return { left, right };
      });
    return {
      plot: boxes("plot")[0] as { left: number; right: number },
      bars: boxes("bar"),
      texts: boxes("end-label"),
    };
  });

for (const width of [320, 800]) {
  test(`the texts at the ends stay whole at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 600 });
    await open(page);
    const { plot, bars, texts } = await measure(page);
    expect(texts).toHaveLength(9);
    for (const text of texts) {
      expect(text.left).toBeGreaterThanOrEqual(plot.left - 1);
      expect(text.right).toBeLessThanOrEqual(plot.right + 1);
    }
    // Two of one bar never lie on each other.
    for (let row = 0; row < 4; row++) {
      expect(texts[row * 2]?.right).toBeLessThanOrEqual((texts[row * 2 + 1]?.left ?? 0) + 1);
    }
    // In the middle there is room beyond the bar, so they stand right there.
    const [short, dot] = [bars[3], bars[4]];
    const near = (a = 0, b = 0) => expect(Math.abs(a - b)).toBeLessThan(6);
    near(texts[6]?.right, short?.left);
    near(texts[7]?.left, short?.right);
    near(texts[8]?.left, dot?.right);
  });
}

test("a range without a length is a round dot", async ({ page }) => {
  await open(page);
  const box = await page.locator("[data-equal]").boundingBox();
  expect(box?.width).toBeGreaterThan(8);
  expect(Math.abs((box?.width ?? 0) - (box?.height ?? 1))).toBeLessThan(0.5);
});
