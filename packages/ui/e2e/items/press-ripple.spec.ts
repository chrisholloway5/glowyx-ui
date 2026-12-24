import { expect, type Page, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

const { open } = itemPage("press-ripple");
testEffectPage("press-ripple", open, { scene: "Save" });

const waves = (page: Page) => page.locator("[data-press-ripple-wave]");

async function boxOf(page: Page, name: RegExp | string = /Saved/) {
  const box = await page.getByText(name, { exact: true }).boundingBox();
  if (!box) throw new Error("No box");
  return box;
}

/** What moves on the wave, and how large and strong it is once that is over. */
const settled = (page: Page) =>
  waves(page).evaluate((wave) => {
    const all = wave.getAnimations() as CSSAnimation[];
    for (const one of all) one.finish();
    const { x, y, width, height } = wave.getBoundingClientRect();
    return {
      moves: all.map((one) => one.animationName),
      opacity: getComputedStyle(wave).opacity,
      x: x + width / 2,
      y: y + height / 2,
      width,
      image: getComputedStyle(wave).backgroundImage,
    };
  });

test("grows from under the mouse over the whole button and no further, and lets the click through", {
  tag: "@engines",
}, async ({ page }) => {
  const ripple = await open(page, "Save");
  // The press takes the focus from it, and holds its wave all the same.
  await page.getByRole("textbox").focus();
  const box = await boxOf(page);
  await page.mouse.move(box.x + 20, box.y + 10);
  await page.mouse.down();
  await expect(waves(page)).toHaveCount(1);
  const wave = await settled(page);
  expect(wave.moves).toEqual(["glowyx-press-ripple-grow"]);
  expect(wave.opacity).toBe("1");
  expect(wave.x).toBeCloseTo(box.x + 20, 0);
  expect(wave.y).toBeCloseTo(box.y + 10, 0);
  // The button had no position of its own. The box that clips the wave is the button's all the same.
  const clip = await ripple.boundingBox();
  expect(Math.abs((clip?.width ?? 0) - box.width)).toBeLessThan(2.5);
  expect(Math.abs((clip?.x ?? 0) - box.x)).toBeLessThanOrEqual(1);
  await page.mouse.up();
  await expect(page.getByRole("button")).toHaveText("Saved 1");
  await expect(waves(page)).toHaveCount(0);
});

test("starts under the mouse in a button that is drawn larger", async ({ page }) => {
  await open(page, "Scaled");
  const box = await boxOf(page);
  await page.mouse.move(box.x + 40, box.y + 20);
  await page.mouse.down();
  const wave = await settled(page);
  expect(wave.x).toBeCloseTo(box.x + 40, 0);
  expect(wave.y).toBeCloseTo(box.y + 20, 0);
});

test("tints the button and moves nothing with reduced motion, and shows nothing in forced colours", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Save");
  const box = await boxOf(page);
  await page.mouse.move(box.x + 20, box.y + 10);
  await page.mouse.down();
  const wave = await settled(page);
  expect(wave.moves).toEqual(["glowyx-press-ripple-tint"]);
  expect(wave.image).toBe("none");
  expect(Math.abs(wave.width - box.width)).toBeLessThan(2.5);
  if (browserName === "webkit") return; // It has no forced colours.
  await page.emulateMedia({ forcedColors: "active" });
  await expect(waves(page)).toBeHidden();
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("answers a tap, and leaves nothing behind when the page is scrolled", async ({ page }) => {
    await open(page, "Rows");
    // Every wave there ever was, however short.
    await page.evaluate(() => {
      const seen = { count: 0 };
      Object.assign(window, { seen });
      new MutationObserver((all) => {
        for (const { addedNodes } of all) {
          for (const node of addedNodes) {
            if ((node as Element).matches?.("[data-press-ripple-wave]")) seen.count++;
          }
        }
      }).observe(document.body, { childList: true, subtree: true });
    });
    const count = () =>
      page.evaluate(() => (window as unknown as { seen: { count: number } }).seen.count);
    const session = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", y?: number) =>
      session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: y === undefined ? [] : [{ x: 80, y }],
      });
    await touch("touchStart", 300);
    for (let y = 280; y >= 100; y -= 20) await touch("touchMove", y);
    await touch("touchEnd");
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(50);
    // Longer than a finger is waited for.
    await page.waitForTimeout(150);
    expect(await count()).toBe(0);
    await page.touchscreen.tap(80, 200);
    await expect.poll(count).toBe(1);
  });
});
