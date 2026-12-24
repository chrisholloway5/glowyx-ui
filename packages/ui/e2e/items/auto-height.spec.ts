import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("auto-height");

/** Presses a button and reads a size of the box in every frame from then on, for so many ms. */
const trace = (root: Locator, button: string, side: "width" | "height", ms: number) =>
  root.evaluate(
    async (el, [name, axis, time]) => {
      const sizes = [el.getBoundingClientRect()[axis]];
      [...document.querySelectorAll("button")].find((b) => b.textContent === name)?.click();
      const end = performance.now() + time;
      while (performance.now() < end) {
        await new Promise(requestAnimationFrame);
        sizes.push(el.getBoundingClientRect()[axis]);
      }
      return sizes;
    },
    [button, side, ms] as const,
  );

const styleOf = (root: Locator) =>
  root.evaluate((el) => ({
    clipped: getComputedStyle(el).overflowY,
    moving: el.getAnimations().length,
  }));

/** A browser says so when a size changes in answer to a size. Nothing may hear of it. */
const watchLoops = (page: Page) =>
  page.addInitScript(() => {
    window.addEventListener("error", ({ message }) =>
      document.documentElement.setAttribute("data-error", message),
    );
    addEventListener("DOMContentLoaded", () => new ResizeObserver(() => {}).observe(document.body));
  });

test("grows and shrinks softly, and cuts nothing off at rest", async ({ page }) => {
  await watchLoops(page);
  const root = await open(page, "List");
  expect(await styleOf(root)).toEqual({ clipped: "visible", moving: 0 });
  const up = await trace(root, "More", "height", 800);
  const [first, second] = up as [number, number];
  const top = up.at(-1) as number;
  expect(top - first).toBeCloseTo(150, 0);
  // No jump in the first frame, no step back, nothing beyond its end.
  expect(second - first).toBeLessThan(75);
  up.reduce((before, now) => {
    expect(now).toBeGreaterThanOrEqual(before - 0.1);
    return now;
  });
  expect(new Set(up.map(Math.round)).size).toBeGreaterThan(5);
  await expect(page.locator("body")).toHaveAttribute("data-settled", "");
  expect(await styleOf(root)).toEqual({ clipped: "visible", moving: 0 });
  const down = await trace(root, "One", "height", 800);
  expect(down.at(-1)).toBeCloseTo(first - 30, 0);
  expect(Math.max(...down)).toBeLessThanOrEqual(top + 0.1);
  await expect(page.locator("html")).not.toHaveAttribute("data-error");
});

test("stands still while the window gets narrower", async ({ page }) => {
  const root = await open(page, "List");
  const before = (await root.boundingBox())?.height ?? 0;
  await page.setViewportSize({ width: 260, height: 600 });
  await expect.poll(async () => (await root.boundingBox())?.height ?? 0).toBeGreaterThan(before);
  expect((await styleOf(root)).moving).toBe(0);
});

test("follows the width too, with its words in one line", async ({ page }) => {
  const root = await open(page, "Toolbar");
  const line = (await root.boundingBox())?.height;
  const heights = trace(root, "More", "width", 800);
  const widths = await heights;
  expect(widths.at(-1)).toBeGreaterThan((widths[0] as number) + 80);
  expect((widths[1] as number) - (widths[0] as number)).toBeLessThan(80);
  expect(new Set(widths.map(Math.round)).size).toBeGreaterThan(5);
  expect((await root.boundingBox())?.height).toBeCloseTo(line ?? 0, 0);
});

test("goes along with a panel inside that opens", async ({ page }) => {
  const root = await open(page, "Panel");
  const heights = await trace(root, "Details", "height", 700);
  expect(heights.at(-1)).toBeGreaterThan(200);
  expect((await styleOf(root)).moving).toBe(0);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("has the new height at once", async ({ page }) => {
    const root = await open(page, "List");
    const heights = await trace(root, "More", "height", 100);
    expect(new Set(heights.slice(2).map(Math.round)).size).toBe(1);
  });
});
