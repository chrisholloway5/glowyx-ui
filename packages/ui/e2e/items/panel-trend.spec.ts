import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "panel-trend", show: "block" };
const bars = (page: Page) => page.locator("[data-slot=stacked-bar-chart-bar]");

async function choose(page: Page, select: string, option: string) {
  await page.getByRole("combobox", { name: select }).click();
  await page.getByRole("option", { name: option }).click();
  await expect(page.getByRole("option", { name: option })).toHaveCount(0);
}

test("a split and a step are chosen, and a part is hidden by its name", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await openPiece(page, show);
  await choose(page, "Split by", "Kind of customer");
  await expect(bars(page)).toHaveCount(36);
  await choose(page, "Step", "By month");
  await expect(bars(page)).toHaveCount(12);
  await page.getByRole("button", { name: "Farms" }).click();
  await expect(bars(page)).toHaveCount(8);
  await choose(page, "Step", "By day");
  await expect(page.locator("[data-slot=area-chart]")).toBeVisible();
});

test("nothing moves when the figures come, and hardly anything when they are split", async ({
  page,
}) => {
  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const heightOf = async (props: Record<string, unknown>) => {
      await openPiece(page, show, { props });
      await page.waitForTimeout(400);
      return (await page.locator("[data-slot=chart-panel]").boundingBox())?.height ?? 0;
    };
    const plain = await heightOf({});
    // A phone's foot takes one line or two.
    expect(Math.abs((await heightOf({ status: "loading" })) - plain)).toBeLessThanOrEqual(30);
    if (width === 1280) {
      const split = await heightOf({ defaultSplit: "district" });
      expect(Math.abs(split - plain)).toBeLessThanOrEqual(2);
    }
  }
});

test("the table stands where the chart stood, and scrolls there", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPiece(page, show, { props: { defaultSplit: "district", defaultStep: "day" } });
  const panel = page.locator("[data-slot=chart-panel]");
  const before = await panel.boundingBox();
  await page.getByRole("radio", { name: "Table" }).click();
  await expect(page.getByRole("columnheader", { name: "Hillside" })).toBeVisible();
  const after = await panel.boundingBox();
  expect(Math.abs((after?.height ?? 0) - (before?.height ?? 0))).toBeLessThanOrEqual(2);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
});

test("the axis of a phone has room for its dates", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openPiece(page, show, { props: { defaultStep: "day" } });
  const names = page.locator("[data-slot=line-chart-index-label]:not([data-hidden])");
  await expect(names.first()).toBeVisible();
  const boxes = await names.evaluateAll((all) =>
    all
      .map((one) => one.getBoundingClientRect())
      .filter(({ width }) => width > 0)
      .map(({ left, right }) => ({ left, right }))
      .sort((a, b) => a.left - b.left),
  );
  expect(boxes.length).toBeGreaterThan(1);
  boxes.slice(1).forEach(({ left }, at) => {
    expect(left).toBeGreaterThanOrEqual((boxes[at]?.right ?? 0) - 1);
  });
});
