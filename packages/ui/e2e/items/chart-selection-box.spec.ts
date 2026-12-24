import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/chart-selection-box.fixture");

/** Where a place of the plot is on the screen, in percent from the left and from the top. */
async function placeOf(page: Page, x: number, y: number) {
  const box = await page.locator('[data-slot="chart-frame-plot"]').boundingBox();
  if (!box) throw new Error("no plot");
  return { x: box.x + (box.width * x) / 100, y: box.y + (box.height * y) / 100 };
}
const rows = (page: Page) => page.getByTestId("rows");
const box = (page: Page) => page.locator('[data-slot="chart-frame-selection-box"]');

async function drag(page: Page, from: [number, number], to: [number, number]) {
  const start = await placeOf(page, ...from);
  const end = await placeOf(page, ...to);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 5 });
  await page.mouse.up();
}

test("a mouse draws a box, moves its edge, and Escape clears it", async ({ page }) => {
  await open(page);
  await drag(page, [30, 70], [70, 30]);
  await expect(rows(page)).toHaveText("2,3");
  await expect(page.getByTestId("picked")).toHaveText("none");
  await drag(page, [70, 50], [90, 50]);
  await drag(page, [60, 30], [60, 10]);
  await expect(rows(page)).toHaveText("2,3,4");
  // What is outside pales, and so do the halves of the dots on the edge of the plot.
  const mask = await page
    .locator('[data-slot="chart-frame-marks"]')
    .evaluate((marks) => [getComputedStyle(marks).maskImage, getComputedStyle(marks).maskClip]);
  expect(mask[0]).toMatch(/linear-gradient.*linear-gradient/);
  expect(mask[1]).toContain("no-clip");
  await page.keyboard.press("Escape");
  await expect(box(page)).toHaveCount(0);
  await expect(rows(page)).toHaveText("");
});

test("a click picks one point, and the tooltip comes back after a drag", async ({ page }) => {
  await open(page);
  const at = await placeOf(page, 40, 60);
  await page.mouse.click(at.x, at.y);
  await expect(page.getByTestId("picked")).toHaveText("40");
  await expect(box(page)).toHaveCount(0);
  await drag(page, [10, 95], [50, 45]);
  await page.mouse.move(at.x + 2, at.y);
  await expect(page.locator('[data-slot="chart-tooltip"]')).toBeVisible();
});

test("the cross beside the box clears it by mouse, and picks nothing", async ({ page }) => {
  await open(page);
  await drag(page, [30, 70], [70, 30]);
  await page.getByRole("button", { name: "Clear selection" }).click();
  await expect(box(page)).toHaveCount(0);
  await expect(page.getByTestId("picked")).toHaveText("none");
});

test("the count goes when it has no room, and the plot stays where it is", async ({ page }) => {
  await page.setViewportSize({ width: 300, height: 700 });
  await open(page);
  const before = await placeOf(page, 0, 0);
  await drag(page, [30, 70], [70, 30]);
  expect(await placeOf(page, 0, 0)).toEqual(before);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(300);
});

test.describe("by touch", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 700 } });

  async function slide(page: Page, from: [number, number], to: [number, number]) {
    const client = await page.context().newCDPSession(page);
    const start = await placeOf(page, ...from);
    const end = await placeOf(page, ...to);
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [start] });
    for (let step = 1; step <= 6; step++) {
      await client.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [
          {
            x: start.x + ((end.x - start.x) * step) / 6,
            y: start.y + ((end.y - start.y) * step) / 6,
          },
        ],
      });
    }
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  }

  test("a finger scrolls until Select is pressed, and then draws", async ({ page }) => {
    await open(page);
    await slide(page, [50, 95], [50, 5]);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(20);
    await expect(box(page)).toHaveCount(0);

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByRole("button", { name: "Select", exact: true }).tap();
    await slide(page, [30, 70], [70, 30]);
    await expect(rows(page)).toHaveText("2,3");
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("two taps set two corners", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "Select", exact: true }).tap();
    const first = await placeOf(page, 30, 70);
    const second = await placeOf(page, 70, 30);
    await page.touchscreen.tap(first.x, first.y);
    await page.touchscreen.tap(second.x, second.y);
    await expect(rows(page)).toHaveText("2,3");
    await expect(page.locator('[data-slot="chart-frame-selection"][data-drawing]')).toHaveCount(0);
    await expect(page.getByTestId("picked")).toHaveText("none");
  });
});
