import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/pie-chart.fixture");

const chart = (page: Page, label: string) => page.getByRole("figure", { name: label });
/** The boxes of what is written beside or on the slices, without what CSS hides. */
const boxes = (page: Page, label: string, slot: string) =>
  chart(page, label)
    .locator(`[data-slot="${slot}"]`)
    .evaluateAll((all) =>
      all.flatMap((el) => {
        const { left, right, top, bottom, width } = el.getBoundingClientRect();
        return width > 0 ? [{ text: el.textContent ?? "", left, right, top, bottom }] : [];
      }),
    );

for (const label of ["Close slices", "Half", "Ten slices"]) {
  test(`the names of "${label}" keep clear of each other and of the pie`, async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 2000 });
    await open(page);
    const names = await boxes(page, label, "pie-chart-label");
    expect(names.length).toBeGreaterThan(4);
    const figure = await chart(page, label).boundingBox();
    const slices = await boxes(page, label, "pie-chart-slice");
    const left = Math.min(...slices.map((slice) => slice.left));
    const right = Math.max(...slices.map((slice) => slice.right));
    names.forEach((a, i) => {
      expect(a.right <= left || a.left >= right, a.text).toBe(true);
      expect(a.left, a.text).toBeGreaterThanOrEqual((figure?.x ?? 0) - 0.5);
      expect(a.right, a.text).toBeLessThanOrEqual((figure?.x ?? 0) + (figure?.width ?? 0) + 0.5);
      for (const b of names.slice(i + 1)) {
        const apart =
          a.right <= b.left ||
          b.right <= a.left ||
          a.bottom <= b.top + 0.5 ||
          b.bottom <= a.top + 0.5;
        expect(apart, `${a.text} and ${b.text}`).toBe(true);
      }
    });
    await expect(chart(page, label).locator('[data-slot="chart-legend"]')).toBeHidden();
  });
}

test("a narrow chart has its names in the legend, and one set of buttons", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 2000 });
  await open(page);
  expect(await boxes(page, "Close slices", "pie-chart-label")).toHaveLength(0);
  const buttons = chart(page, "Close slices").getByRole("button");
  await expect(buttons).toHaveCount(5);
  await buttons.filter({ hasText: "Partners" }).click();
  await expect(buttons.filter({ hasText: "Partners" })).toHaveAttribute("aria-pressed", "true");
  await page.setViewportSize({ width: 640, height: 2000 });
  await expect(buttons).toHaveCount(5);
  await expect(buttons.filter({ hasText: "Partners" })).toHaveAttribute("aria-pressed", "true");
});

test("a slice that is pulled far out is drawn whole", async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 2400 });
  await open(page);
  const slice = chart(page, "Pulled out").locator('[data-slot="pie-chart-slice"]').nth(1);
  // The outermost pixels of the slice are its own and not cut off at the edge of the drawing.
  await slice.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      slice.evaluate((el) => {
        const { left, width, top } = el.getBoundingClientRect();
        return document.elementFromPoint(left + width / 2, top + 1) === el;
      }),
    )
    .toBe(true);
});
