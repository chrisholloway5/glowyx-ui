import { expect, type Page, test } from "@playwright/test";
import {
  contrastNextToText,
  expectGoesOnFromPause,
  itemPage,
  testEffectPage,
  worstContrast,
} from "./page.js";

const { open } = itemPage("grid-pattern");
testEffectPage("grid-pattern", open, { scene: "Hero", continuous: true });

test("fills its section, lets clicks through, and is gone on paper and in forced colours", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  const root = await open(page, "Hero");
  const section = page.locator("section");
  expect(await root.boundingBox()).toEqual(await section.boundingBox());
  // Nothing but light is in the corner, so a click there is the section's.
  const hit = await section.evaluate((el) => {
    const { right, bottom } = el.getBoundingClientRect();
    return document.elementFromPoint(right - 4, bottom - 4) === el;
  });
  expect(hit).toBe(true);
  await page.emulateMedia({ media: "print" });
  await expect(root).toBeHidden();
  if (browserName === "webkit") return; // It has no forced colours.
  await page.emulateMedia({ media: "screen", forcedColors: "active" });
  await expect(root).toBeHidden();
});

/** The largest difference in any colour channel of two pictures of one size, from 0 to 255. */
function difference(page: Page, one: Buffer, other: Buffer): Promise<number> {
  return page.evaluate(
    async (pictures) => {
      const [a, b] = await Promise.all(
        pictures.map(async (png) => {
          const image = new Image();
          image.src = `data:image/png;base64,${png}`;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext("2d");
          context?.drawImage(image, 0, 0);
          return context?.getImageData(0, 0, image.width, image.height).data;
        }),
      );
      if (!a || !b || a.length !== b.length) throw new Error("The pictures differ in size");
      let most = 0;
      for (let i = 0; i < a.length; i++) most = Math.max(most, Math.abs((a[i] ?? 0) - (b[i] ?? 0)));
      return most;
    },
    [one.toString("base64"), other.toString("base64")],
  );
}

/** Stops every animation in the page at a share of its cycle, from 0 to 1. */
async function hold(page: Page, share: number): Promise<void> {
  await page.evaluate(async (at) => {
    const all = document.getAnimations();
    if (!all.length) throw new Error("Nothing to hold");
    for (const animation of all) {
      animation.pause();
      animation.currentTime = at * Number(animation.effect?.getComputedTiming().duration);
    }
    await Promise.all(all.map((animation) => animation.ready));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, share);
}

test("shows its first frame when it stands still, and without script", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 480 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Bare");
  const still = await page.screenshot();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, "Bare", { hydrate: "never" });
  await page.waitForTimeout(2000);
  expect(await difference(page, still, await page.screenshot())).toBeLessThanOrEqual(8);
  await open(page, "Bare");
  // Chromium can paint a light about a pixel away when it is held just as it starts.
  await page.waitForFunction(() => {
    const all = document.getAnimations();
    return all.length === 2 && all.every((animation) => Number(animation.currentTime) > 300);
  });
  await hold(page, 0);
  expect(await difference(page, still, await page.screenshot())).toBeLessThanOrEqual(8);
  // And there is something to compare: a third of the way on, the light is elsewhere.
  await hold(page, 0.33);
  expect(await difference(page, still, await page.screenshot())).toBeGreaterThan(8);
});

test("pausing holds the frame it is on, and playing goes on from there", {
  tag: "@engines",
}, async ({ page }) => {
  await expectGoesOnFromPause(page, await open(page, "Hero"));
});

// The light crosses in 27 s, and the second one half a cycle later. This shows a whole cycle.
const moments = Array.from({ length: 14 }, (_, i) => i * 2);

for (const dark of [false, true]) {
  const mode = dark ? "dark" : "light";

  for (const width of [960, 320]) {
    test(`text over the dots stays readable, ${mode}, ${width} px`, { tag: "@engines" }, async ({
      page,
    }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width, height: 480 });
      await open(page, "Hero", { dark });
      const found = await contrastNextToText(page, page.locator("h1, p"), moments);
      expect(Math.min(...found)).toBeGreaterThanOrEqual(4.5);
    });
  }

  test(`the marks keep to their limits, ${mode}`, { tag: "@engines" }, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 960, height: 480 });
    for (const [scene, colour, limit] of [
      ["Bare", "var(--foreground)", 3],
      ["Lines", "var(--foreground)", 3],
      ["Faint", "var(--muted-foreground)", 4.5],
    ] as const) {
      await open(page, scene, { dark });
      const worst = await worstContrast(page, page.locator("section"), colour, moments);
      expect(worst, scene).toBeGreaterThanOrEqual(limit);
    }
  });
}

test("the resting sheet is there without script", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Hero", { hydrate: "never" });
  const [opacity, colour] = await root.locator("[data-grid-pattern-rest]").evaluate((sheet) => {
    const style = getComputedStyle(sheet);
    return [Number(style.opacity), style.backgroundColor];
  });
  expect(opacity).toBeCloseTo(0.22, 2);
  expect(colour).not.toBe("rgba(0, 0, 0, 0)");
});

test("a new gap or variant doesn't start the light again", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Changing");
  const starts = () =>
    root.evaluate(async (el) => {
      const all = el.getAnimations({ subtree: true });
      await Promise.all(all.map((animation) => animation.ready));
      return all.map((animation) => animation.startTime);
    });
  // Until the observer reports, the lights are paused and have no start time.
  await expect(root).not.toHaveAttribute("data-paused");
  const before = await starts();
  expect(before).toHaveLength(2);
  await page.getByRole("button", { name: "Change" }).click();
  await expect(root).toHaveAttribute("data-variant", "lines");
  expect(await starts()).toEqual(before);
});
