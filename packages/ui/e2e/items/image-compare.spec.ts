import { expect, type Page, test } from "@playwright/test";
import type { ImageCompareProps } from "../../src/components/ui/image-compare.js";
import { fixture } from "../support.js";

const load = fixture("../items/image-compare.fixture", "body { margin: 0 }");

declare global {
  interface Window {
    showCompare: (props?: ImageCompareProps, width?: number) => void;
  }
}

/** The whole is 600 by 300, from the first side, at the upper left corner of the page. */
async function open(page: Page, props: ImageCompareProps = {}, width = 600) {
  await load(page);
  await page.evaluate(([props, width]) => window.showCompare(props, width), [
    props,
    width,
  ] as const);
  await expect(page.getByRole("img", { name: "Red" })).toBeVisible();
}
const slider = (page: Page) => page.getByRole("slider", { name: "Compare" });
const boxOf = async (page: Page, slot: string) => {
  const box = await page.locator(`[data-slot=image-compare${slot}]`).first().boundingBox();
  if (!box) throw new Error(`${slot} has no box`);
  return box;
};
/** The slot of the side that a place belongs to. */
const sideAt = (page: Page, x: number, y: number) =>
  page.evaluate(
    ([x, y]) =>
      document
        .elementFromPoint(x, y)
        ?.closest("[data-slot=image-compare-before],[data-slot=image-compare-after]")
        ?.getAttribute("data-slot"),
    [x, y] as const,
  );

test("both sides fill the box of the first, and each is cut at the line", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, { defaultValue: 30 });
  expect(await boxOf(page, "")).toEqual({ x: 0, y: 0, width: 600, height: 300 });
  for (const name of ["Blue", "Red"]) {
    expect(await page.getByRole("img", { name }).boundingBox()).toEqual({
      x: 0,
      y: 0,
      width: 600,
      height: 300,
    });
  }
  expect(await sideAt(page, 170, 250)).toBe("image-compare-before");
  expect(await sideAt(page, 190, 250)).toBe("image-compare-after");
});

test("a drag from a link moves the line, and a press on it goes to the link", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, { defaultValue: 80 });
  const link = page.getByRole("link", { name: "Blue link" });
  const { x, y } = (await link.boundingBox()) as { x: number; y: number };
  await page.mouse.move(x + 5, y + 5);
  await page.mouse.down();
  await page.mouse.move(x + 60, y + 5, { steps: 4 });
  await page.mouse.move(300, y + 5, { steps: 4 });
  await page.mouse.up();
  await expect(slider(page)).toHaveValue("50");
  expect(new URL(page.url()).hash).toBe("");

  await link.click();
  await expect(page).toHaveURL(/#blue$/);
  await expect(slider(page)).toHaveValue("50");

  // Under the first side: nobody can press it, but the keyboard brings it out.
  expect(await sideAt(page, 50, 70)).toBe("image-compare-before");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Red link" })).toBeFocused();
  await expect.poll(() => sideAt(page, 50, 70)).toBe("image-compare-after");
});

test("a label goes when its side is narrower, and the handle stays whole at both ends", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  /** How much of a label is to be seen. */
  const seen = (name: string) =>
    page.getByText(name, { exact: true }).evaluate((label) => {
      const own = label.getBoundingClientRect();
      const box = (label.parentElement as Element).getBoundingClientRect();
      return Math.max(0, Math.min(own.bottom, box.bottom) - Math.max(own.top, box.top));
    });
  expect(await seen("Before")).toBe(24);
  await slider(page).press("Home");
  await expect.poll(() => seen("Before")).toBe(0);
  expect(await seen("After")).toBe(24);
  expect((await boxOf(page, "-knob")).x).toBeCloseTo(4, 0);
  await slider(page).press("End");
  await expect.poll(() => seen("After")).toBe(0);
  const knob = await boxOf(page, "-knob");
  expect(knob.x + knob.width).toBeCloseTo(596, 0);

  await open(page, { orientation: "vertical" });
  expect((await page.getByText("After").boundingBox())?.height).toBe(24);
  await slider(page).press("End");
  await expect.poll(async () => (await page.getByText("After").boundingBox())?.height ?? 0).toBe(0);
});

test("both stand below each other where there is no room beside, and side by side on paper", async ({
  page,
}) => {
  await open(page, { mode: "side-by-side" });
  expect((await boxOf(page, "-after")).x).toBe(304);
  await open(page, { mode: "side-by-side" }, 360);
  expect((await boxOf(page, "-after")).x).toBe(0);
  for (const mode of ["slide", "fade"] as const) {
    await open(page, { mode });
    await page.emulateMedia({ media: "print" });
    expect((await boxOf(page, "-before")).width).toBe(296);
    expect((await boxOf(page, "-after")).x).toBe(304);
    await expect(page.locator("[data-slot=image-compare-after]")).toHaveCSS("opacity", "1");
    await expect(page.locator("[data-slot=image-compare-knob]")).toBeHidden();
    await page.emulateMedia({ media: null });
  }
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  /** Real touches, which the browser may take to scroll. Chromium only. */
  async function swipe(page: Page, [x, y]: [number, number], [dx, dy]: [number, number]) {
    const session = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", points: object[]) =>
      session.send("Input.dispatchTouchEvent", { type, touchPoints: points as never });
    await touch("touchStart", [{ x, y }]);
    for (let i = 1; i <= 8; i++) {
      await touch("touchMove", [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8 }]);
    }
    await touch("touchEnd", []);
  }
  const scrolled = (page: Page) => page.evaluate(() => scrollY);

  test("a swipe up on the picture scrolls the page, and one sideways drags the line", async ({
    page,
  }) => {
    await open(page);
    await swipe(page, [450, 250], [-300, 0]);
    await expect(slider(page)).toHaveValue("25");
    expect(await scrolled(page)).toBe(0);
    await swipe(page, [450, 250], [0, -160]);
    await expect.poll(() => scrolled(page)).toBeGreaterThan(60);
    await expect(slider(page)).toHaveValue("25");
  });

  test("an upright one scrolls too, and its handle drags", async ({ page }) => {
    await open(page, { orientation: "vertical" });
    await swipe(page, [300, 150], [0, 60]);
    await expect(slider(page)).toHaveValue("70");
    expect(await scrolled(page)).toBe(0);
    await swipe(page, [450, 280], [0, -200]);
    await expect.poll(() => scrolled(page)).toBeGreaterThan(60);
    await expect(slider(page)).toHaveValue("70");
  });
});
