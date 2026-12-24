import { expect, type Locator, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

const { open } = itemPage("pulse-ring");
testEffectPage("pulse-ring", open, { scene: "Pill", continuous: true });
const tag = "@engines";

/** Holds each ring at a part of its way, and says how far its middle line is from the button's edge there. */
const at = (root: Locator, part: number) =>
  root.evaluate(async (el, part) => {
    for (const one of el.getAnimations({ subtree: true })) {
      one.pause();
      one.currentTime = Number(one.effect?.getTiming().delay) + part * 1500;
    }
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const button = (el.firstElementChild as Element).getBoundingClientRect();
    return [...el.querySelectorAll("rect")].map((ring) => {
      // The box of the shape itself, without its line.
      const { x, y, width, height } = ring.getBBox();
      const { opacity, rx } = getComputedStyle(ring);
      return {
        sides: [-x, -y, x + width - button.width, y + height - button.height],
        opacity: Number(opacity),
        corner: Number.parseFloat(rx),
      };
    });
  }, part);

const count = (root: Locator) => root.locator("svg").count();

test("goes out as far on all sides of a wide pill, with its corners", { tag }, async ({ page }) => {
  const root = await open(page, "Pill");
  await expect.poll(() => count(root)).toBe(1);
  for (const part of [0, 0.3, 0.7, 0.999]) {
    for (const { sides, corner } of await at(root, part)) {
      const [first = 0] = sides;
      for (const side of sides) expect(Math.abs(side - first)).toBeLessThan(0.1);
      // An even ring round a corner has the corner's own radius and the way it went.
      expect(corner).toBeCloseTo(20 + first, 0);
    }
  }
  const [start, end] = [await at(root, 0), await at(root, 0.999)];
  expect(start[0]?.sides[0]).toBeCloseTo(0, 0);
  expect(start[0]?.opacity).toBe(0);
  expect(end[0]?.sides[0]).toBeCloseTo(10, 0);
  expect(end[0]?.opacity).toBeLessThan(0.02);
});

test("takes no room, and leaves the child's box as it is", { tag }, async ({ page }) => {
  await open(page, "Alone");
  const boxes = await page.locator("button").evaluateAll((all) =>
    all.map((one) => {
      const { y, width, height } = one.getBoundingClientRect();
      // Firefox counts in sixtieths of a pixel.
      return { y, width: Math.round(width * 10), height };
    }),
  );
  expect(boxes[0]).toEqual(boxes[1]);
});

test("comes to rest after three pulses, within five seconds", { tag }, async ({ page }) => {
  const root = await open(page, "Three");
  await expect.poll(() => count(root)).toBe(1);
  const seconds = await root.evaluate((el) =>
    Math.max(
      ...el
        .getAnimations({ subtree: true })
        .map((one) => Number(one.effect?.getComputedTiming().endTime) / 1000),
    ),
  );
  expect(seconds).toBeLessThan(5);
  await expect.poll(() => count(root), { timeout: 6000 }).toBe(0);
});

test("lets the rings under way finish when it is over, and starts again", { tag }, async ({
  page,
}) => {
  const root = await open(page, "Square");
  await page.waitForTimeout(700);
  await page.getByRole("button", { name: "Seen" }).click();
  await page.waitForTimeout(100);
  expect(await count(root)).toBe(1);
  await expect.poll(() => count(root), { timeout: 3000 }).toBe(0);
  await page.getByRole("button", { name: "New" }).click();
  await expect.poll(() => count(root)).toBe(1);
});

/** The rings that can be seen, and how far out they are. */
const seen = (root: Locator) =>
  root.evaluate((el) =>
    [...el.querySelectorAll("rect")]
      .filter((ring) => Number(getComputedStyle(ring).opacity) > 0)
      .map((ring) => Math.round(-ring.getBBox().x)),
  );

test("shows one still ring half way with reduced motion, and while it is paused", {
  tag,
}, async ({ page }) => {
  const root = await open(page, "Pill");
  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect.poll(() => seen(root)).toEqual([5]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => seen(root)).toEqual([5]);
  const still = await open(page, "Pill");
  await expect.poll(() => seen(still)).toEqual([5]);
  await page.getByRole("button", { name: "Seen" }).click();
  await expect.poll(() => count(still)).toBe(0);
});
