import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

const { open: openPage } = itemPage("weight-text");
const everywhere = { tag: "@engines" };

// The docs' own font, which has every weight from 100 to 900.
const font = readFileSync(
  join(import.meta.dirname, "../../../../apps/docs/src/fonts/archivo.woff2"),
).toString("base64");

/** Opens a scene in a font with a weight axis. */
const open = (async (page, ...rest) => {
  const root = await openPage(page, ...rest);
  await page.addStyleTag({
    content: `@font-face{font-family:Weighted;src:url(data:font/woff2;base64,${font});font-weight:100 900}`,
  });
  await page.evaluate(() => document.fonts.load("400 32px Weighted"));
  return root;
}) as typeof openPage;

testEffectPage("weight-text", open, { scene: "Wave", continuous: true });

/** Holds every loop at so many ms. */
const hold = (root: Locator, at: number) =>
  root.evaluate(async (el, at) => {
    const all = el.getAnimations({ subtree: true });
    for (const animation of all) {
      animation.pause();
      animation.currentTime = at;
    }
    await Promise.all(all.map((animation) => animation.ready));
  }, at);
const weights = (root: Locator) =>
  root
    .locator("[data-weight-text-piece]")
    .evaluateAll((all) => all.map((one) => Number(getComputedStyle(one).fontWeight)));
/** Whether two lists of places are the same, but for what a browser rounds when it cuts a word in letters. */
const same = (a: readonly number[][], b: readonly number[][]) =>
  a.length === b.length &&
  a.every((place, i) => place.every((one, j) => Math.abs(one - (b[i]?.[j] ?? 0)) < 0.3));
/** Where each of these stands. */
const places = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((all) =>
    all.map((one) => {
      const { x, y, width, height } = one.getBoundingClientRect();
      return [x, y, width, height];
    }),
  );
/** How wide the visible letters of the first word are. */
const inkWidth = (page: Page) =>
  page
    .locator("[data-weight-text-ink]")
    .first()
    .evaluate((ink) => {
      const range = document.createRange();
      range.selectNodeContents(ink);
      return range.getBoundingClientRect().width;
    });

test(
  "the weight runs through the letters and leaves them all at rest",
  everywhere,
  async ({ page }) => {
    const root = await open(page, "Wave");
    await expect(root).not.toHaveAttribute("data-paused");
    await hold(root, 0);
    expect(new Set(await weights(root))).toEqual(new Set([300]));
    const words = await places(page, "[data-weight-text-word]");
    let last = -1;
    for (const at of [700, 1300, 1900, 2400]) {
      await hold(root, at);
      const now = await weights(root);
      const heaviest = Math.max(...now);
      expect(heaviest, `${at} ms`).toBeGreaterThan(700);
      expect(heaviest, `${at} ms`).toBeLessThanOrEqual(800);
      expect(Math.min(...now), `${at} ms`).toBe(300);
      const crest = now.indexOf(heaviest);
      expect(crest, `${at} ms`).toBeGreaterThan(last);
      last = crest;
      expect(same(await places(page, "[data-weight-text-word]"), words), `${at} ms`).toBe(true);
    }
  },
);

test(
  "a headline that breathes moves nothing and breaks no other line",
  everywhere,
  async ({ page }) => {
    const root = await open(page, "Paragraph");
    await hold(root, 0);
    const thin = await inkWidth(page);
    const all = "[data-weight-text-word], #after, p";
    const before = await places(page, all);
    for (const at of [400, 900, 1499, 2200]) {
      await hold(root, at);
      expect(same(await places(page, all), before), `${at} ms`).toBe(true);
    }
    // The font does grow wider: without the twin it would have moved.
    await hold(root, 1499);
    expect((await weights(root))[0]).toBeGreaterThan(780);
    expect(await inkWidth(page)).toBeGreaterThan(thin + 3);
  },
);

test("a link under the pointer or with focus moves no neighbour", everywhere, async ({ page }) => {
  await open(page, "Menu");
  const links = await places(page, "a");
  const second = page.locator("a").nth(1);
  await second.hover();
  await expect.poll(() => weights(second)).toEqual(Array(8).fill(800));
  expect(same(await places(page, "a"), links)).toBe(true);
  expect(await weights(page.locator("a").first())).toEqual(Array(5).fill(300));
  await page.mouse.move(0, 400);
  await expect.poll(() => weights(second)).toEqual(Array(8).fill(300));
  await page.keyboard.press("Tab");
  await second.focus();
  await expect.poll(() => weights(second)).toEqual(Array(8).fill(800));
});

test("gains weight on its way to the middle of the window", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 });
  const root = await open(page, "Scroll");
  const at = async (share: number) => {
    await root.evaluate((el, share) => {
      const { top, height } = el.getBoundingClientRect();
      window.scrollBy(0, top + height / 2 - innerHeight * share);
    }, share);
    await page.waitForTimeout(150);
    return (await weights(root))[0] ?? 0;
  };
  // It comes in below at a height of its own, which is part of the way.
  expect(await at(0.98)).toBeLessThan(400);
  const half = await at(0.75);
  expect(half).toBeGreaterThan(450);
  expect(half).toBeLessThan(650);
  expect(await at(0.5)).toBeGreaterThan(780);
  expect(await at(0.3)).toBeGreaterThan(780);
});

test(
  "is light at once with reduced motion, and answers the pointer at once",
  everywhere,
  async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "Menu");
    const first = page.locator("a").first();
    await first.hover();
    expect(await weights(first)).toEqual(Array(5).fill(800));
    await open(page, "Paragraph");
    expect(await weights(page.locator("p"))).toEqual([300]);
  },
);

test("keeps the order of other scripts, and breaks a long word", everywhere, async ({ page }) => {
  await open(page, "Scripts");
  const arabic = await places(page, "#arabic [data-weight-text-word]");
  // From right to left, in each line.
  expect(arabic[0]?.[0]).toBeGreaterThan(arabic[1]?.[0] ?? 0);
  const long = await places(page, "#long, #long [data-weight-text-word]");
  expect(long[1]?.[2]).toBeLessThanOrEqual(long[0]?.[2] ?? 0);
  expect(long[1]?.[3]).toBeGreaterThan(100);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThanOrEqual(0);
});
