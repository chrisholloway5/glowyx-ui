import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/transfer-progress-icon.fixture");

/** Lets every change come to its end, but not what turns without one. */
const settled = (page: Page) =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    for (const animation of document.getAnimations()) {
      if (animation instanceof CSSTransition) animation.finish();
    }
  });

/** How much of the ring is drawn, where it begins and ends in degrees from the top, and its middle. */
const ring = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((svg) => {
    const arc = svg.querySelector("[data-slot=transfer-progress-icon-arc]") as SVGCircleElement;
    const drawn = Number.parseFloat(getComputedStyle(arc).strokeDasharray);
    const grid = (svg as SVGSVGElement).getScreenCTM()?.inverse();
    const place = (part: number) => {
      const { x, y } = arc
        .getPointAtLength(part * arc.getTotalLength())
        .matrixTransform(arc.getScreenCTM() ?? undefined)
        .matrixTransform(grid);
      return (Math.round((Math.atan2(x - 12, 12 - y) * 180) / Math.PI) + 360) % 360;
    };
    return { drawn, from: place(0), to: place(drawn / 100) };
  });

const turning = (page: Page) =>
  page.evaluate(
    () =>
      document
        .getAnimations()
        .filter(({ playState }) => playState === "running")
        .filter((animation) => animation instanceof CSSAnimation).length,
  );

test("a known value fills the ring from the top, and an unknown one turns", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect(await ring(page, "known")).toEqual({ drawn: 40, from: 0, to: 144 });
  expect((await ring(page, "unknown")).drawn).toBe(25);
  // The quarter of the unknown one, and nothing else.
  expect(await turning(page)).toBe(1);
});

test("the ring stands while it is paused, and closes from where it is", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "paused" }).click();
  await settled(page);
  expect(await turning(page)).toBe(0);
  const held = await ring(page, "unknown");
  expect(held.drawn).toBe(25);
  await page.getByRole("button", { name: "done" }).click();
  await settled(page);
  expect(await ring(page, "unknown")).toMatchObject({ drawn: 100, from: held.from });
  expect(await ring(page, "known")).toMatchObject({ drawn: 100 });
  expect(await turning(page)).toBe(0);
});

test("a failed one breaks open at the foot, whether its size was known or not", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "failed" }).click();
  await settled(page);
  for (const id of ["known", "unknown"]) {
    expect(await ring(page, id)).toEqual({ drawn: 80, from: 216, to: 144 });
  }
  expect(await turning(page)).toBe(0);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("nothing turns and every change is instant", async ({ page }) => {
    await open(page);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    // Three quarters, or it would pass for a transfer that is a quarter done.
    expect((await ring(page, "unknown")).drawn).toBe(75);
    for (const name of ["waiting", "done"]) {
      await page.getByRole("button", { name }).click();
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    }
    expect((await ring(page, "unknown")).drawn).toBe(100);
  });
});
