import type { Locator } from "@playwright/test";
import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/linear-gauge.fixture");

/** The boxes of the texts that show, in reading order. */
const boxesOf = async (texts: Locator) => {
  const boxes = await Promise.all((await texts.all()).map((text) => text.boundingBox()));
  return boxes.filter((box) => box !== null && box.width > 0) as {
    x: number;
    y: number;
    width: number;
    height: number;
  }[];
};

for (const width of [320, 480, 900]) {
  test(`keeps labels and numbers apart and inside at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 600 });
    await open(page);
    const gauge = page.getByTestId("close");
    const root = await gauge.boundingBox();
    for (const slot of ["label", "number"]) {
      const boxes = await boxesOf(gauge.locator(`[data-slot=linear-gauge-${slot}]`));
      expect(boxes.length).toBeGreaterThan(slot === "label" ? 3 : 2);
      const sorted = boxes.sort((a, b) => a.x - b.x);
      sorted.forEach((box, i) => {
        const before = sorted[i - 1];
        if (before) expect(box.x).toBeGreaterThanOrEqual(before.x + before.width - 0.5);
      });
      expect(sorted[0]?.x).toBeGreaterThanOrEqual((root?.x ?? 0) - 1);
      const last = sorted.at(-1) as (typeof sorted)[number];
      expect(last.x + last.width).toBeLessThanOrEqual((root?.x ?? 0) + (root?.width ?? 0) + 1);
    }
  });
}

test("keeps the labels of an upright scale apart", async ({ page }) => {
  await open(page);
  const boxes = await boxesOf(
    page.getByTestId("upright").locator("[data-slot=linear-gauge-label]"),
  );
  const sorted = boxes.sort((a, b) => a.y - b.y);
  expect(sorted).toHaveLength(4);
  sorted.forEach((box, i) => {
    const before = sorted[i - 1];
    if (before) expect(box.y).toBeGreaterThanOrEqual(before.y + before.height - 0.5);
  });
});

test("keeps a long reading at the end of the scale inside", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page);
  const gauge = page.getByTestId("end");
  const root = await gauge.boundingBox();
  const value = await gauge.locator("[data-slot=linear-gauge-value]").boundingBox();
  expect((value?.x ?? 0) + (value?.width ?? 0)).toBeLessThanOrEqual(
    (root?.x ?? 0) + (root?.width ?? 0) + 1,
  );
});
