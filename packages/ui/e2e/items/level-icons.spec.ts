import { expect, type Page, test } from "@playwright/test";
import sharp from "sharp";
import { fixture } from "../support.js";

const open = fixture("../items/level-icons.fixture");

/** Presses the button, and ends what it starts. */
async function change(page: Page) {
  await page.getByRole("button").click();
  await page.mouse.move(0, 0);
  await page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    for (const animation of document.getAnimations()) {
      if (animation instanceof CSSTransition) animation.finish();
    }
  });
}

/** Whether the ground shows at some places of an icon's grid of 24. */
async function empty(page: Page, id: string, places: [number, number][]) {
  const image = sharp(await page.getByTestId(id).screenshot());
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });
  return places.map(([x, y]) => {
    const pixel =
      Math.floor((x / 24) * info.width) + Math.floor((y / 24) * info.height) * info.width;
    // The ground has no green, the icon is white.
    return Number(data[pixel * info.channels + 1]) < 20;
  });
}

/** Where a part begins and ends in the grid of its icon. */
const place = (page: Page, id: string, part: string) =>
  page.getByTestId(id).evaluate((svg, part) => {
    const around = svg.getBoundingClientRect();
    const box = svg.querySelector(`[data-slot$=${part}]`)?.getBoundingClientRect() ?? around;
    const units = (px: number) => Math.round((px / around.width) * 240) / 10;
    return {
      left: units(box.left - around.left),
      right: units(box.right - around.left),
      top: units(box.top - around.top),
      bottom: units(box.bottom - around.top),
    };
  }, part);

/** How strongly each arc shows, together with the search that lies over it. */
const arcs = (page: Page) =>
  page.getByTestId("wifi").evaluate((svg) => {
    const strength = (one: Element | null | undefined) =>
      one ? Number(getComputedStyle(one).opacity) : 0;
    const search = svg.querySelector("[data-slot$=-search]");
    return Array.from(svg.querySelectorAll("[data-slot$=-bar]"), (bar, index) => {
      const over = strength(search) * strength(search?.children[index]);
      return 1 - (1 - strength(bar)) * (1 - over);
    });
  });

test("a battery fills from where a line begins, and from its foot", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  expect(await place(page, "half", "-fill")).toMatchObject({ left: 4, right: 10 });
  const upright = await place(page, "upright", "-fill");
  expect(upright).toMatchObject({ top: 14, bottom: 20 });
  await page.evaluate(() => {
    document.documentElement.dir = "rtl";
  });
  expect(await place(page, "half", "-fill")).toMatchObject({ left: 14, right: 20 });
  expect(await place(page, "upright", "-fill")).toEqual(upright);
  // The bars grow towards the end of the line, the dot of the arcs stays in the middle.
  const first = await place(page, "signal", "-bar");
  expect(first.left).toBeGreaterThan(18);
});

test("a mark cuts its room out, so the ground shows around it", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  // In the fill where the bolt will stand, on the bolt, and left of it.
  const battery: [number, number][] = [
    [15.7, 12],
    [19.6, 12],
    [10, 12],
  ];
  // On the third bar beside the slash, and on the slash between two bars.
  const signal: [number, number][] = [
    [14.67, 12.5],
    [12, 12],
  ];
  expect(await empty(page, "battery", battery)).toEqual([false, true, false]);
  expect(await empty(page, "signal", signal)).toEqual([false, true]);
  await change(page);
  expect(await empty(page, "battery", battery)).toEqual([true, false, false]);
  expect(await empty(page, "signal", signal)).toEqual([true, false]);
});

test("a search goes over to the level without a jump", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  // Held where the third arc is at its brightest, which the level won't light.
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      animation.pause();
      animation.currentTime = 1000;
    }
  });
  const during = await arcs(page);
  expect(during[2]).toBeCloseTo(1, 1);
  await page.evaluate(async () => {
    document.querySelector("button")?.click();
    await new Promise(requestAnimationFrame);
    for (const animation of document.getAnimations()) {
      if (!(animation instanceof CSSTransition)) continue;
      animation.pause();
      animation.currentTime = 0;
    }
  });
  expect(await arcs(page)).toEqual(during.map((strength) => expect.closeTo(strength, 1)));
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      if (animation instanceof CSSTransition) animation.finish();
    }
  });
  expect(await arcs(page)).toEqual([1, 1, 0.25]);
});

test("a search that has ended doesn't go on unseen", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const running = () =>
    page.evaluate(
      () => document.getAnimations().filter(({ playState }) => playState === "running").length,
    );
  // One for each arc, and nothing else plays when the page opens.
  expect(await running()).toBe(3);
  await change(page);
  expect(await running()).toBe(0);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("a search stands still at half strength", async ({ page }) => {
    await open(page);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    expect(await arcs(page)).toEqual([0.5, 0.5, 0.5].map((half) => expect.closeTo(half, 1)));
    await page.getByRole("button").click();
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    expect(await arcs(page)).toEqual([1, 1, 0.25]);
  });
});
