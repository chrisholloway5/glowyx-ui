import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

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

const settled = (page: Page) =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await Promise.all(document.getAnimations().map(({ finished }) => finished));
  });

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
        const line = (box.width / 24) * 1.25;
        return Array.from(svg.querySelectorAll("path, rect"), (part) =>
          part.getBoundingClientRect(),
        ).filter(
          (part) =>
            part.left - line < box.left ||
            part.top - line < box.top ||
            part.right + line > box.right ||
            part.bottom + line > box.bottom,
        ).length;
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
