import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/funnel-chart.fixture");

const parts = (page: Page, label: string, name: string) =>
  page
    .getByRole("figure", { name: label })
    .locator(`[data-slot="funnel-chart-${name}"]`)
    .evaluateAll((all) =>
      all.map((el) => {
        const { left, right, top, bottom } = el.getBoundingClientRect();
        return { left, right, top, bottom };
      }),
    );

for (const [width, standing] of [
  [1280, true],
  [360, false],
] as const) {
  test(`horizontal steps ${standing ? "stand side by side" : "run down"} at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1200 });
    await open(page);
    const steps = await parts(page, "Hiring", "step");
    const bars = await parts(page, "Hiring", "bar");
    expect(steps).toHaveLength(6);
    steps.forEach((step, i) => {
      const before = steps[i - 1];
      if (!before) return;
      if (standing) expect(step.left).toBeGreaterThan(before.right);
      else expect(step.top).toBeGreaterThan(before.bottom);
    });
    // The length of a bar is its number, whichever way it runs.
    const length = (i: number) => {
      const bar = bars[i] as (typeof bars)[number];
      return standing ? bar.bottom - bar.top : bar.right - bar.left;
    };
    expect(length(1) / length(0)).toBeCloseTo(620 / 1840, 1);
    // A shape between two bars reaches from the one to the other.
    const [flow] = await parts(page, "Hiring", "flow");
    const [from, to] = standing ? (["right", "left"] as const) : (["bottom", "top"] as const);
    const [start, end] = standing ? (["left", "right"] as const) : (["top", "bottom"] as const);
    expect(Math.abs((flow?.[start] ?? 0) - (bars[0]?.[from] ?? 0))).toBeLessThan(1);
    expect(Math.abs((flow?.[end] ?? 0) - (bars[1]?.[to] ?? 0))).toBeLessThan(1);
  });
}

test("twelve steps run down in a place that six would fill", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1600 });
  await open(page);
  const [first, second] = await parts(page, "Twelve steps", "step");
  expect(second?.top).toBeGreaterThan(first?.bottom ?? Number.POSITIVE_INFINITY);
  const [figure] = await page
    .getByRole("figure", { name: "Twelve steps" })
    .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().width));
  expect((first?.right ?? 0) - (first?.left ?? 0)).toBeCloseTo(figure ?? 0, 0);
});

test("a press anywhere on a step picks it", async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 2400 });
  await open(page);
  const chart = page.getByRole("figure", { name: "Odd steps" });
  const step = chart.getByRole("listitem").filter({ hasText: "Nobody" });
  const box = await step.boundingBox();
  await step.click({ position: { x: (box?.width ?? 0) - 8, y: (box?.height ?? 0) / 2 } });
  await expect(chart.getByRole("button", { name: "Nobody" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
