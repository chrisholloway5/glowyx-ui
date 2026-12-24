import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/chart-frame.fixture");

const chart = (page: Page, label: string) => page.getByRole("figure", { name: label });
/** The boxes of the parts with a slot in one chart, those that can't be seen left out. */
const boxes = (page: Page, label: string, slot: string) =>
  chart(page, label)
    .locator(`[data-slot="${slot}"]`)
    .evaluateAll((all) =>
      all.flatMap((el) => {
        const { left, right, top, bottom, width } = el.getBoundingClientRect();
        const seen = width > 0 && getComputedStyle(el).visibility === "visible";
        return seen ? [{ text: el.textContent ?? "", left, right, top, bottom }] : [];
      }),
    );

for (const width of [320, 768, 1280]) {
  test(`index labels never touch, and the last one shows, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    for (const [label, last] of [
      ["Days", /Mar/],
      ["Branches", /Botanical Garden/],
    ] as const) {
      const labels = (await boxes(page, label, "chart-frame-index-label")).sort(
        (a, b) => a.left - b.left,
      );
      expect(labels.length, label).toBeGreaterThan(0);
      expect(labels.at(-1)?.text, label).toMatch(last);
      expect(labels[0]?.left, label).toBeGreaterThanOrEqual(0);
      expect(labels.at(-1)?.right, label).toBeLessThanOrEqual(width);
      labels.forEach((each, i) => {
        const before = labels[i - 1];
        if (before) expect(each.left - before.right, each.text).toBeGreaterThan(2);
      });
    }
    // Numbers in full have their room, too.
    for (const { left, text } of await boxes(page, "Branches", "chart-frame-tick-text")) {
      expect(left, text).toBeGreaterThanOrEqual(0);
    }
  });
}

for (const width of [320, 1280]) {
  test(`the tooltip and the pills stay in the chart at every row, at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    const slider = page.getByRole("slider", { name: "Branches" });
    await slider.focus();
    await page.keyboard.press("Home");
    const figure = await chart(page, "Branches").boundingBox();
    if (!figure) throw new Error("The chart has no box.");
    for (let row = 0; row < 7; row++) {
      for (const slot of ["chart-tooltip", "chart-frame-value-pill", "chart-frame-index-pill"]) {
        const [box] = await boxes(page, "Branches", slot);
        if (!box) {
          expect(slot).not.toBe("chart-tooltip");
          continue;
        }
        expect(box.left, `${slot} ${row}`).toBeGreaterThanOrEqual(figure.x - 0.5);
        expect(box.right, `${slot} ${row}`).toBeLessThanOrEqual(figure.x + figure.width + 0.5);
      }
      await page.keyboard.press("ArrowRight");
    }
  });
}

test("a wide plot scrolls under a value axis that stays, with the cursor's row in view", async ({
  page,
}) => {
  await page.setViewportSize({ width: 500, height: 900 });
  await open(page);
  const scroll = chart(page, "Wide").locator('[data-slot="chart-frame-scroll"]');
  const [tick] = await boxes(page, "Wide", "chart-frame-tick");
  const slider = page.getByRole("slider", { name: "Wide" });
  await slider.focus();
  const inside = async (row: string) => {
    await expect(slider).toHaveAttribute("aria-valuetext", new RegExp(`^${row}`));
    const view = await scroll.boundingBox();
    const [dot] = await boxes(page, "Wide", "chart-frame-active-dot");
    if (!view || !dot) throw new Error("There is no plot or no dot.");
    expect(dot.right).toBeGreaterThan(view.x);
    expect(dot.left).toBeLessThan(view.x + view.width);
    // The slider, and with it the focus ring, stays over the part that shows.
    expect((await slider.boundingBox())?.x).toBeCloseTo(view.x, 0);
  };
  await page.keyboard.press("End");
  await inside("2026-03-01");
  const end = await scroll.evaluate((el) => el.scrollLeft);
  expect(end).toBeGreaterThan(500);
  await page.keyboard.press("Home");
  await inside("2026-01-01");
  expect(await scroll.evaluate((el) => el.scrollLeft)).toBeLessThan(end);
  expect((await boxes(page, "Wide", "chart-frame-tick"))[0]?.left).toBe(tick?.left);
  // The page itself doesn't scroll sideways.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(500);
});

test("a mouse meets the row under it", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await open(page);
  const plot = await chart(page, "Branches")
    .locator('[data-slot="chart-frame-plot"]')
    .boundingBox();
  if (!plot) throw new Error("The plot has no box.");
  await page.mouse.move(plot.x + plot.width / 2 + 3, plot.y + 40);
  const title = chart(page, "Branches").locator('[data-slot="chart-tooltip-title"]');
  await expect(title).toHaveText("Airport");
  await page.mouse.move(plot.x + plot.width - 2, plot.y + 40);
  await expect(title).toHaveText("Botanical Garden");
  await page.mouse.move(2, 2);
  await expect(title).toHaveCount(0);
});
