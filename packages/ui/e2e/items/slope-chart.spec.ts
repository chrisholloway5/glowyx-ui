import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/slope-chart.fixture");

for (const width of [320, 1280]) {
  test(`thirty names at one side don't cover each other, ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    const chart = page.getByRole("figure", { name: "Visitors by shop" });
    for (const side of ["start", "end"]) {
      const labels = chart.locator(`[data-side="${side}"] [data-slot="slope-chart-label"]`);
      // Those without room are there for the measuring, and don't show.
      const shown = labels.filter({ visible: true });
      await expect(labels).toHaveCount(30);
      const boxes = await shown.evaluateAll((all) =>
        all
          .map((one) => one.getBoundingClientRect())
          .map(({ top, bottom, left, right }) => ({ top, bottom, left, right }))
          .sort((a, b) => a.top - b.top),
      );
      expect(boxes.length).toBeGreaterThan(10);
      for (const [i, { bottom, left, right }] of boxes.entries()) {
        expect(left).toBeGreaterThanOrEqual(0);
        expect(right).toBeLessThanOrEqual(width);
        const next = boxes[i + 1];
        if (next) expect(next.top).toBeGreaterThanOrEqual(bottom - 0.5);
      }
    }
  });
}

test("a press on a name picks its line", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  const label = page
    .getByRole("figure", { name: "Visitors by shop" })
    .locator('[data-side="end"] [data-slot="slope-chart-label"]')
    .filter({ visible: true })
    .last();
  const name = await label.locator('[data-slot="slope-chart-name"]').textContent();
  await label.click();
  await expect(page.locator("output")).toHaveText(name ?? "");
});

for (const width of [320, 1280]) {
  test(`long names of two columns don't cover each other, ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    const heads = page
      .getByRole("figure", { name: "Long heads" })
      .locator('[data-slot="slope-chart-head"]');
    const [first, last] = [await heads.first().boundingBox(), await heads.last().boundingBox()];
    if (!first || !last) throw new Error("No heads.");
    expect(first.x).toBeGreaterThanOrEqual(0);
    expect(last.x).toBeGreaterThanOrEqual(first.x + first.width);
    expect(last.x + last.width).toBeLessThanOrEqual(width);
  });
}

test("a short name of wide letters stays on one line", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  const names = await page
    .getByRole("figure", { name: "Wide letters" })
    .locator('[data-slot="slope-chart-name"]')
    .evaluateAll((all) => all.map((name) => [name.textContent, name.clientHeight]));
  expect(names).toHaveLength(6);
  expect(names.filter(([, height]) => height !== 16)).toEqual([]);
});
