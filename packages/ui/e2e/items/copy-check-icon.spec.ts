import { expect, type Page, test } from "@playwright/test";
import { fixture, settled } from "../support.js";

const open = fixture("../items/copy-check-icon.fixture");
const shapes = ["sheets", "link", "clipboard"];

/** How much of the drawing and of the tick shows, and how much of the tick's line is still to come. */
const shown = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((svg) => {
    const style = (part: string) => {
      const element = svg.querySelector(`[data-slot=copy-check-icon-${part}]`);
      if (!element) throw new Error(`no ${part}`);
      return getComputedStyle(element);
    };
    return [
      Number(style("drawing").opacity),
      Number(style("tick").opacity),
      Number.parseFloat(style("tick").strokeDashoffset),
    ];
  });

const press = (page: Page) => page.getByRole("button", { name: "Switch" }).click();

test("shows the drawing or the tick, never both once it is still", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  for (const id of shapes) expect(await shown(page, id), id).toEqual([1, 0, 100]);
  await press(page);
  await settled(page);
  for (const id of shapes) expect(await shown(page, id), id).toEqual([0, 1, 0]);
  await press(page);
  await settled(page);
  for (const id of shapes) expect(await shown(page, id), id).toEqual([1, 0, 100]);
});

test("the tick fades on the way back and isn't undrawn", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await press(page);
  await settled(page);
  // Pressed from the page's own script: by the time a test hears of a press, 150 ms are over.
  await page.evaluate(async () => {
    document.querySelector("button")?.click();
    await new Promise(requestAnimationFrame);
    for (const animation of document.getAnimations()) {
      animation.pause();
      animation.currentTime = 75;
    }
  });
  const [, tick, left] = await shown(page, "sheets");
  expect(tick).toBeGreaterThan(0);
  expect(tick).toBeLessThan(1);
  expect(left).toBe(0);
});

test("both drawings lie inside the icon's box, bold too", async ({ page }) => {
  await open(page);
  for (const state of ["off", "on"]) {
    if (state === "on") await press(page);
    await settled(page);
    for (const id of shapes) {
      const outside = await page.getByTestId(id).evaluate((svg) => {
        const box = svg.getBoundingClientRect();
        // The shapes without their lines, whose width Firefox counts into the box of an element and the others don't.
        return Array.from(svg.querySelectorAll<SVGGraphicsElement>("path, rect"), (part) => {
          const { x, y, width, height } = part.getBBox();
          const toPage = part.getScreenCTM() as DOMMatrix;
          const from = new DOMPoint(x - 1.25, y - 1.25).matrixTransform(toPage);
          const to = new DOMPoint(x + width + 1.25, y + height + 1.25).matrixTransform(toPage);
          return [from.x - box.left, from.y - box.top, box.right - to.x, box.bottom - to.y];
        }).filter((rooms) => Math.min(...rooms) < -0.01).length;
      });
      expect(outside, `${id} ${state}`).toBe(0);
    }
  }
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("changes at once", { tag: "@engines" }, async ({ page }) => {
    await open(page);
    await press(page);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    for (const id of shapes) expect(await shown(page, id), id).toEqual([0, 1, 0]);
  });
});
