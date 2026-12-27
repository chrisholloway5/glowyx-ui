import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/usual-range-chart.fixture");

test("the keys walk the days, and a narrow chart doesn't scroll sideways", async ({ page }) => {
  await open(page);
  const slider = page.getByRole("slider", { name: "Visitors", exact: true });
  await slider.focus();
  await page.keyboard.press("Home");
  await expect(slider).toHaveAttribute("aria-valuetext", /^January 1: .*usual .* to .*years?$/);
  await expect(page.locator('[data-slot="usual-range-chart-path-area"]').first()).toBeAttached();
  const chart = page.locator('[data-slot="usual-range-chart"]').first();
  expect(await chart.evaluate((box) => box.scrollWidth <= box.clientWidth)).toBe(true);
});

test("the sentence never takes the plot's room, and stays inside the chart", async ({ page }) => {
  await open(page);
  const sizes = await page.locator('[data-slot="usual-range-chart"]').evaluateAll((charts) =>
    charts.map((chart) => {
      const find = (part: string) =>
        chart.querySelector(`[data-slot="usual-range-chart-${part}"]`)?.getBoundingClientRect();
      const [own, plot, words] = [chart.getBoundingClientRect(), find("plot"), find("standing")];
      return {
        plot: plot?.height ?? 0,
        over: (words?.bottom ?? 0) - own.bottom,
        height: own.height,
      };
    }),
  );
  expect(sizes).toHaveLength(6);
  for (const { plot, over } of sizes) {
    expect(plot).toBeGreaterThanOrEqual(71);
    expect(over).toBeLessThanOrEqual(0.5);
  }
  expect(sizes.at(-1)?.height).toBeCloseTo(384, 0);
});
