import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/gauge.fixture");

test("has no empty lower half, and keeps its texts inside at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  const half = await page.getByTestId("half").locator("[data-slot=gauge-dial]").boundingBox();
  expect((half?.height ?? 0) / (half?.width ?? 1)).toBeLessThan(0.62);
  for (const id of ["half", "long"]) {
    const root = await page.getByTestId(id).boundingBox();
    const value = await page.getByTestId(id).locator("[data-slot=gauge-value]").boundingBox();
    expect(value?.x ?? 0).toBeGreaterThanOrEqual((root?.x ?? 0) - 1);
    expect((value?.x ?? 0) + (value?.width ?? 0)).toBeLessThanOrEqual(
      (root?.x ?? 0) + (root?.width ?? 0) + 1,
    );
    expect((value?.y ?? 0) + (value?.height ?? 0)).toBeLessThanOrEqual(
      (root?.y ?? 0) + (root?.height ?? 0) + 1,
    );
  }
});

test("moves at once with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const needle = page.getByTestId("half").locator("[data-slot=gauge-needle]");
  expect(await needle.evaluate((el) => getComputedStyle(el).transitionProperty)).toBe("none");
});

test("keeps the needle off the number, wherever it points", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const gauges = await page.getByTestId("needle").all();
  expect(gauges).toHaveLength(6);
  for (const gauge of gauges) {
    const crossed = await gauge.evaluate((root) => {
      const of = (name: string) =>
        root.querySelector(`[data-slot=gauge-${name}]`) as SVGPathElement;
      const hand = of("hand");
      const box = of("value").getBoundingClientRect();
      const matrix = hand.getScreenCTM() as DOMMatrix;
      const length = hand.getTotalLength();
      // The line box of the number has a little room above its digits.
      return Array.from({ length: 101 }, (_, i) =>
        hand.getPointAtLength((length * i) / 100).matrixTransform(matrix),
      ).some((p) => p.x > box.left && p.x < box.right && p.y > box.top + 4 && p.y < box.bottom);
    });
    expect(crossed).toBe(false);
  }
});

test("is as high without a reading as with one", async ({ page }) => {
  await open(page);
  const known = await page.getByTestId("needle").first().boundingBox();
  const none = await page.getByTestId("rest").boundingBox();
  expect(none?.height).toBeCloseTo(known?.height ?? 0, 0);
});

test("keeps the numbers round the arc inside", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  for (const id of ["ticks", "half"]) {
    const root = await page.getByTestId(id).boundingBox();
    for (const tick of await page.getByTestId(id).locator("[data-slot=gauge-tick]").all()) {
      const box = await tick.boundingBox();
      expect(box?.x ?? 0).toBeGreaterThanOrEqual((root?.x ?? 0) - 1);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(
        (root?.x ?? 0) + (root?.width ?? 0) + 1,
      );
    }
  }
});
