import { expect, type Page, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

const { open } = itemPage("floating-reactions");
testEffectPage("floating-reactions", open, { scene: "End" });

/** Holds all that rise at a share of their way, and reads where they and the layer are. */
const at = (page: Page, share: number) =>
  page.evaluate((share) => {
    const box = (el: Element) => {
      const { left, right, top, bottom } = el.getBoundingClientRect();
      return { left, right, top, bottom, middle: (left + right) / 2 };
    };
    const all = [...document.querySelectorAll("[data-floating-reactions-one]")];
    for (const animation of all.flatMap((one) => one.getAnimations())) {
      animation.pause();
      animation.currentTime = share * Number(animation.effect?.getComputedTiming().endTime);
    }
    return {
      stage: box(document.querySelector("[data-stage]") as Element),
      signs: all.map((one) => box(one.firstElementChild as Element)),
      names: all.map((one) => box(one.lastElementChild as Element)),
      opacity: all.map((one) => Number(getComputedStyle(one).opacity)),
    };
  }, share);
const mean = (list: number[]) => list.reduce((sum, value) => sum + value, 0) / list.length;

for (const [scene, dir, side] of [
  ["End", "ltr", "right"],
  ["End", "rtl", "left"],
  ["Start", "ltr", "left"],
] as const) {
  test(`rises at its side and stays in the layer with its name, ${scene} ${dir}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, scene, { dir });
    await page.getByRole("button", { name: "Send eight" }).click();
    await expect(page.locator("[data-floating-reactions-one]")).toHaveCount(8);
    const first = await at(page, 0.12);
    const { stage } = first;
    const gap = mean(first.signs.map((sign) => Math.abs(sign.middle - stage[side])));
    expect(gap).toBeLessThan((stage.right - stage.left) / 2);
    for (const share of [0.12, 0.33, 0.67, 0.95]) {
      const { signs, names } = await at(page, share);
      for (const one of [...signs, ...names]) {
        expect(one.left).toBeGreaterThanOrEqual(stage.left);
        expect(one.right).toBeLessThanOrEqual(stage.right);
        expect(one.bottom).toBeLessThanOrEqual(stage.bottom);
      }
    }
    const last = await at(page, 0.6);
    expect(mean(last.signs.map(({ top }) => top))).toBeLessThan(
      mean(first.signs.map(({ top }) => top)) - 100,
    );
    expect((await at(page, 1)).opacity).toEqual(Array(8).fill(0));
  });
}

test("begins where the button is, at the nearest edge when that lies below the layer", async ({
  page,
}) => {
  await open(page, "End");
  const button = page.getByRole("button", { name: "Send from here" });
  await button.click();
  const { signs, stage } = await at(page, 0);
  const box = await button.boundingBox();
  expect(signs[0]?.middle).toBeCloseTo((box?.x ?? 0) + (box?.width ?? 0) / 2, 0);
  expect(Math.abs((signs[0]?.top ?? 0) - stage.bottom)).toBeLessThan(20);
});

test("a count at the edge can be read whole", async ({ page }) => {
  await open(page, "Same");
  await page.getByRole("button", { name: "Send three of each" }).click();
  await expect(page.locator("[data-floating-reactions-count]")).toHaveCount(8);
  for (const share of [0.12, 0.33, 0.67]) {
    const { stage } = await at(page, share);
    const rights = await page
      .locator("[data-floating-reactions-count]")
      .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().right));
    expect(Math.max(...rights)).toBeLessThanOrEqual(stage.right);
  }
});

test("lets presses through, never makes the page scroll, and leaves nothing behind", async ({
  page,
}) => {
  await open(page, "End");
  const all = page.locator("[data-floating-reactions-one]");
  await page.getByRole("button", { name: "Send eight" }).click();
  await expect(all).toHaveCount(8);
  // Held on their way: a slow machine would find them gone.
  for (const [times, share] of [0.1, 0.5, 0.95].entries()) {
    await at(page, share);
    await page.mouse.click(250, 380);
    await expect(page.locator("output")).toHaveText(String(times + 1));
    const over = await page.evaluate(() => {
      const { scrollWidth, scrollHeight } = document.documentElement;
      return [scrollWidth <= innerWidth, scrollHeight <= innerHeight];
    });
    expect(over).toEqual([true, true]);
  }
  await expect(all).toHaveCount(8);
  await all.evaluateAll((ones) => {
    for (const animation of ones.flatMap((one) => one.getAnimations())) animation.play();
  });
  await expect(all).toHaveCount(0);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("they appear in their places, spread over the way, and don't rise", async ({ page }) => {
    await open(page, "End");
    await page.getByRole("button", { name: "Send eight" }).click();
    const begin = await at(page, 0.2);
    const end = await at(page, 0.7);
    expect(end.signs).toEqual(begin.signs);
    const tops = begin.signs.map(({ top }) => top);
    expect(Math.max(...tops) - Math.min(...tops)).toBeGreaterThan(60);
  });
});
