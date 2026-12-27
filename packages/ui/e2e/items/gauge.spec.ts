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
