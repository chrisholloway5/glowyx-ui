import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-layout-motion");
const tag = "@engines";

/**
 * Where each element with a key is on the screen before a change, and at each of the given parts of
 * the glide that the change sets off.
 */
const change = (page: Page, parts: number[], selector = "[data-motion-key]") =>
  page.evaluate(
    ({ parts, selector }) => {
      const read = () =>
        Object.fromEntries(
          [...document.querySelectorAll(selector)].map((el) => {
            const { x, y, width, height } = el.getBoundingClientRect();
            // With 0 added, -0 is 0.
            const round = (px: number) => Math.round(px * 10) / 10 + 0;
            return [
              el.textContent,
              { x: round(x), y: round(y), w: round(width), h: round(height) },
            ];
          }),
        );
      const before = read();
      document.querySelector("button")?.click();
      return Promise.resolve().then(() => {
        const all = document.getAnimations();
        const at = parts.map((part) => {
          for (const one of all) {
            one.pause();
            one.currentTime = part * 1000;
          }
          return read();
        });
        return { before, at, count: all.length };
      });
    },
    { parts, selector },
  );

test("glides from the old place to the new one, and on from the middle of a glide", {
  tag,
}, async ({ page }) => {
  await open(page, "List");
  const first = await change(page, [0, 0.999, 0.2]);
  expect(first.count).toBe(4);
  expect(first.at[0]).toEqual(first.before);
  expect(first.at[1]?.Oak?.y).toBeCloseTo(first.before.Yew?.y ?? 0, 0);
  const second = await change(page, [0, 0.999]);
  expect(second.before).toEqual(first.at[2]);
  expect(second.at[0]).toEqual(second.before);
  expect(second.at[1]?.Oak?.y).toBeCloseTo(first.before.Oak?.y ?? 0, 0);
  // The old glides are gone, or they would add up.
  expect(second.count).toBe(4);
});

test("starts at the visible place in a list that is scrolled, and in one that is drawn smaller", {
  tag,
}, async ({ page }) => {
  for (const scene of ["Scroller", "Smaller"]) {
    await open(page, scene);
    if (scene === "Scroller") {
      await page.evaluate(() => {
        const list = document.querySelector("[data-motion-key]")?.parentElement;
        list?.scrollTo(0, 45);
      });
    }
    const { before, at } = await change(page, [0]);
    expect(at[0], scene).toEqual(before);
  }
});

test("carries what is in an element that moves too, and moves it only once", { tag }, async ({
  page,
}) => {
  await open(page, "Groups");
  const { before, at, count } = await change(page, [0, 0.5], "p");
  expect(at[0]).toEqual(before);
  expect(count).toBe(2);
});

test("grows from the old size, with its words in their own shape at every moment", { tag }, async ({
  page,
}) => {
  await open(page, "Opening");
  const words = await change(page, [0, 0.13, 0.5, 0.8], "b");
  for (const { Words } of words.at) {
    // Nothing between two steps is off by more than half a pixel.
    expect(Math.abs((Words?.w ?? 0) - 60)).toBeLessThan(0.6);
    expect(Math.abs((Words?.h ?? 0) - 20)).toBeLessThan(0.6);
    expect(Math.abs((Words?.x ?? 0) - (words.before.Words?.x ?? 0))).toBeLessThan(0.6);
    expect(Math.abs((Words?.y ?? 0) - (words.before.Words?.y ?? 0))).toBeLessThan(0.6);
  }
  const card = await change(page, [0]);
  expect(card.at[0]).toEqual(card.before);
});

test("moves nothing with reduced motion", { tag }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "List");
  expect((await change(page, [])).count).toBe(0);
});
