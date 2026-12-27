import { expect, type Page, test } from "@playwright/test";
import type { ImageMagnifierProps } from "../../src/components/ui/image-magnifier.js";
import { fixture } from "../support.js";
import { placesOnScreen } from "./engines.js";
import { fingersOn } from "./fingers.js";

const load = fixture("../items/image-magnifier.fixture", "body { margin: 0 }");

declare global {
  interface Window {
    showMagnifier: (props?: Partial<ImageMagnifierProps>, end?: boolean) => void;
  }
}

/** The picture is 300 by 200, 100 below the top of the page, at its start or its end. */
async function open(page: Page, props: Partial<ImageMagnifierProps> = {}, end = false) {
  await load(page);
  await page.evaluate(([props, end]) => window.showMagnifier(props, end), [props, end] as const);
  await expect(page.getByRole("button", { name: "Magnify" })).toBeVisible();
}
const slot = (page: Page, name: string) => page.locator(`[data-slot=image-magnifier-${name}]`);
const boxOf = async (page: Page, name: string) => {
  const box = await slot(page, name).boundingBox();
  if (!box) throw new Error(`${name} has no box`);
  return box;
};
const isTooWide = (page: Page) =>
  page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    return scrollWidth > clientWidth;
  });

test("what is under the pointer stays there, larger, and the lens stays in the picture", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, { zoom: 2, lensSize: "sm" }, true);
  const right = await page.evaluate(() => document.documentElement.clientWidth);
  for (const [x, y] of [
    [150, 100],
    [298, 2],
    [2, 198],
  ] as const) {
    await page.mouse.move(right - 300 + x, 100 + y, { steps: 2 });
    await expect(slot(page, "lens")).toHaveCSS("opacity", "1");
    const copy = await boxOf(page, "copy");
    expect(copy.width).toBeCloseTo(600, 0);
    expect(copy.x).toBeCloseTo(right - 300 - x, 0);
    expect(copy.y).toBeCloseTo(100 - y, 0);
    const rim = await boxOf(page, "rim");
    expect(rim.width).toBeCloseTo(96, 0);
    expect(rim.x).toBeCloseTo(right - 300 + Math.min(204, Math.max(0, x - 48)), 0);
    expect(rim.y).toBeCloseTo(100 + Math.min(104, Math.max(0, y - 48)), 0);
    expect(await isTooWide(page)).toBe(false);
  }
  await page.mouse.move(10, 500);
  await expect(slot(page, "lens")).toBeHidden();
});

test("the lens leaves when the page scrolls under the mouse", async ({ page }) => {
  await placesOnScreen(page);
  await open(page);
  await page.mouse.move(150, 200);
  await expect(slot(page, "lens")).toBeVisible();
  await page.mouse.wheel(0, 40);
  await expect(slot(page, "lens")).toBeHidden();
});

test("the panel stands beside the picture, and in it where there is no room", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  await open(page, { view: "beside", zoom: 4 });
  await page.mouse.move(150, 200);
  await expect(slot(page, "panel")).toHaveCSS("opacity", "1");
  expect(await boxOf(page, "panel")).toEqual({ x: 316, y: 100, width: 300, height: 200 });
  // What it shows is what the rectangle stands on.
  expect(await boxOf(page, "area")).toEqual({ x: 112.5, y: 175, width: 75, height: 50 });

  // Less room than the picture is wide: a smaller panel of the same shape.
  await page.setViewportSize({ width: 600, height: 600 });
  await expect.poll(async () => (await boxOf(page, "panel")).width).toBe(276);
  expect((await boxOf(page, "panel")).height).toBe(184);
  expect(await isTooWide(page)).toBe(false);

  await page.setViewportSize({ width: 320, height: 600 });
  await expect(slot(page, "inside")).toBeVisible();
  await expect(slot(page, "panel")).toHaveCount(0);
  expect(await isTooWide(page)).toBe(false);
});

test.describe("in forced colours", () => {
  test.use({ contextOptions: { forcedColors: "active" } });

  test("the button that is on keeps the system's colours under the mouse", async ({ page }) => {
    await open(page);
    const button = page.getByRole("button", { name: "Magnify" });
    await button.click();
    const highlight = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.cssText = "forced-color-adjust: none; background-color: Highlight";
      return getComputedStyle(probe).backgroundColor;
    });
    await expect(button).toHaveCSS("background-color", highlight);
  });
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  /** Real touches, which the browser may take to scroll. */
  async function touches(page: Page) {
    const glass = await fingersOn(page);
    return (type: "touchStart" | "touchMove" | "touchEnd", x?: number, y?: number) =>
      glass(type, x === undefined || y === undefined ? [] : [{ x, y }]);
  }
  const scrolled = (page: Page) => page.evaluate(() => scrollY);

  test("a drag scrolls the page, and with the button on it moves the lens above the finger", async ({
    page,
  }) => {
    await open(page);
    const touch = await touches(page);
    await touch("touchStart", 150, 280);
    for (let y = 270; y >= 220; y -= 10) await touch("touchMove", 150, y);
    await touch("touchEnd");
    await expect.poll(() => scrolled(page)).toBeGreaterThan(20);
    await expect(slot(page, "lens")).toHaveCount(0);

    // The page still rolls on after the finger has gone, and would take the next drag for its own.
    let last = -1;
    await expect
      .poll(async () => {
        const before = last;
        last = await scrolled(page);
        return last - before;
      })
      .toBe(0);
    await page.evaluate(() => scrollTo(0, 0));
    await page.getByRole("button", { name: "Magnify" }).tap();
    expect(await scrolled(page)).toBe(0);
    await touch("touchStart", 100, 280);
    await touch("touchMove", 120, 270);
    await touch("touchMove", 150, 250);
    await expect.poll(async () => (await boxOf(page, "copy")).x).toBeCloseTo(150 - 150 * 2.5, 0);
    const rim = await boxOf(page, "rim");
    expect(rim.y + rim.height).toBeLessThan(250);
    expect(rim.y).toBeGreaterThanOrEqual(0);
    await touch("touchEnd");
    expect(await scrolled(page)).toBe(0);
  });
});
