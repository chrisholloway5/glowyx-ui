import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/favorite-icons.fixture");
const names = ["heart", "star", "bookmark", "thumb", "pin"];

/**
 * How far the line of a part reaches from the icon's own corner, and how much of it shows. Asked
 * point by point: the box of a star that has turned is the box of a turned square.
 */
const part = (icon: Locator, name: string) =>
  icon.evaluate((svg, name) => {
    const path = svg.querySelector<SVGPathElement>(`[data-slot$="-${name}"]`);
    if (!path) throw new Error(`no ${name}`);
    const box = svg.getBoundingClientRect();
    const matrix = path.getScreenCTM() ?? undefined;
    const points = Array.from({ length: 201 }, (_, step) =>
      path.getPointAtLength((path.getTotalLength() * step) / 200).matrixTransform(matrix),
    );
    const xs = points.map(({ x }) => x - box.x);
    const ys = points.map(({ y }) => y - box.y);
    return {
      place: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(Math.round),
      opacity: Number(getComputedStyle(path).opacity),
    };
  }, name);

const settled = (page: Page) =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await Promise.all(document.getAnimations().map(({ finished }) => finished));
  });

test("chosen icons are whole when the page opens, and nothing plays", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  for (const name of names) {
    const icon = page.getByTestId(`${name}-chosen`);
    expect((await part(icon, "fill")).opacity, name).toBe(1);
    expect((await part(page.getByTestId(name), "fill")).opacity, name).toBe(0);
  }
});

test("fills in a pressed Toggle and ends in its old place and size", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  for (const name of names) {
    const icon = page.getByTestId(name);
    const before = await part(icon, "outline");
    expect(before.opacity, name).toBe(1);
    await page.getByRole("button", { name }).click();
    await settled(page);
    expect((await part(icon, "fill")).opacity, name).toBe(1);
    expect(await part(icon, "outline"), name).toEqual(
      await part(page.getByTestId(`${name}-chosen`), "outline"),
    );
    // The pin alone changes for good: it stands up.
    if (name !== "pin") expect(await part(icon, "outline"), name).toEqual(before);
    await page.getByRole("button", { name }).click();
    await settled(page);
    expect((await part(icon, "fill")).opacity, name).toBe(0);
    expect(await part(icon, "outline"), name).toEqual(before);
  }
});

test("dips and comes back larger when chosen, and only fades when taken back", async ({ page }) => {
  await open(page);
  const widths = await page.getByTestId("heart").evaluate(async (svg) => {
    const button = svg.closest("button");
    const outline = svg.querySelector('[data-slot$="-outline"]');
    if (!button || !outline) throw new Error("no button or no outline");
    const rest = outline.getBoundingClientRect().width;
    const at = async (times: number[]) => {
      button.click();
      await new Promise(requestAnimationFrame);
      const animations = document.getAnimations();
      const seen = times.map((time) => {
        for (const animation of animations) {
          animation.pause();
          animation.currentTime = time;
        }
        return outline.getBoundingClientRect().width / rest;
      });
      for (const animation of animations) animation.finish();
      return seen;
    };
    return { chosen: await at([90, 185, 260]), back: await at([30, 90]) };
  });
  const [dip = 0, high = 0, end = 0] = widths.chosen;
  expect(dip).toBeCloseTo(0.85, 1);
  expect(high).toBeGreaterThan(1.04);
  expect(high).toBeLessThan(1.1);
  expect(end).toBeCloseTo(1, 2);
  for (const width of widths.back) expect(width).toBeCloseTo(1, 2);
});

test("a thumb down has its cuff on the same side as a thumb up", async ({ page }) => {
  await open(page);
  /** The middle of the cuff's edge, which lies at 3 on the grid of 24. */
  const seen = (id: string) =>
    page.getByTestId(id).evaluate((svg) => {
      const path = svg.querySelector<SVGPathElement>('[data-slot$="-outline"]');
      if (!path) throw new Error("no outline");
      const box = svg.getBoundingClientRect();
      const points = Array.from({ length: 401 }, (_, step) =>
        path
          .getPointAtLength((path.getTotalLength() * step) / 400)
          .matrixTransform(path.getScreenCTM() ?? undefined),
      ).map(({ x, y }) => [x - box.x, y - box.y] as const);
      const ys = points.filter(([x]) => x < 6.5).map(([, y]) => y);
      return { cuff: Math.round((Math.min(...ys) + Math.max(...ys)) / 2) };
    });
  const up = await seen("up");
  expect(up.cuff).toBeGreaterThan(24);
  // The cuff is still on the left, as far above the middle as it was below.
  expect((await seen("down")).cuff).toBe(48 - up.cuff);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("changes at once", { tag: "@engines" }, async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "heart" }).click();
    const moving = await page
      .getByTestId("heart")
      .evaluate((svg) => svg.getAnimations({ subtree: true }).length);
    expect(moving).toBe(0);
    expect((await part(page.getByTestId("heart"), "fill")).opacity).toBe(1);
  });
});
