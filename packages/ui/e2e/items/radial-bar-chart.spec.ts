import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/radial-bar-chart.fixture");
const chart = (page: Page, label: string) => page.getByRole("figure", { name: label });
/** The boxes of a part of a chart, without what CSS hides. */
const boxes = (page: Page, label: string, slot: string) =>
  chart(page, label)
    .locator(`[data-slot="radial-bar-chart-${slot}"]`)
    .evaluateAll((all) =>
      all.flatMap((el) => {
        const { left, right, top, bottom, width } = el.getBoundingClientRect();
        return width > 0 ? [{ left, right, top, bottom }] : [];
      }),
    );

for (const label of ["Five", "Half", "To press"]) {
  test(`the names of "${label}" end where their rings begin`, async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 1400 });
    await open(page);
    const names = await boxes(page, label, "label");
    const tracks = await boxes(page, label, "track");
    const figure = await chart(page, label).boundingBox();
    expect(names).toHaveLength(tracks.length);
    const svg = (await boxes(page, label, "svg"))[0] ?? { left: 0, right: 0 };
    // The line from the middle of the rings up: a ring of half a turn has nothing before it.
    const line = label === "Half" ? (tracks[0]?.left ?? 0) : (svg.left + svg.right) / 2;
    names.forEach((name, i) => {
      const track = tracks[i] ?? { top: 0 };
      const next = tracks[i + 1] ?? { top: track.top + 40 };
      expect(name.right).toBeCloseTo(line - 8, 0);
      expect(name.left).toBeGreaterThanOrEqual(figure?.x ?? 0);
      const middle = (name.top + name.bottom) / 2;
      expect(middle).toBeGreaterThan(track.top);
      expect(middle).toBeLessThan(next.top);
      if (i > 0) expect(name.top).toBeGreaterThanOrEqual((names[i - 1]?.bottom ?? 0) - 2);
    });
    await expect(chart(page, label).locator('[data-slot="chart-legend"]')).toBeHidden();
  });
}

test("a narrow chart has its names in the legend, and one set of buttons", async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 1400 });
  await open(page);
  expect(await boxes(page, "Five", "label")).toHaveLength(0);
  await expect(chart(page, "Five").locator('[data-slot="chart-legend"]')).toBeVisible();
  const buttons = chart(page, "To press").getByRole("button");
  await expect(buttons).toHaveCount(3);
  await buttons.nth(1).click();
  await expect(buttons.nth(1)).toHaveAttribute("aria-pressed", "true");
  // The picked one stays when the chart gets room and other buttons take over.
  await page.setViewportSize({ width: 640, height: 1400 });
  await expect(buttons).toHaveCount(3);
  await expect(buttons.nth(1)).toHaveAttribute("aria-pressed", "true");
});
