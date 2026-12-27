import { expect, type Locator, type Page, test } from "@playwright/test";
import { contrastNextToText, itemPage } from "./page.js";

const { open } = itemPage("bento-grid");

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The boxes of each grid on the page and of its tiles, all measured at one moment. */
const measured = (page: Page) =>
  page.locator("[data-slot=bento-grid]").evaluateAll((grids) =>
    grids.map((grid) => {
      const box = (element: Element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return { x, y, width, height };
      };
      return {
        grid: box(grid),
        gap: Number.parseFloat(getComputedStyle(grid).rowGap),
        tiles: [...grid.children].map(box),
      };
    }),
  );

/** How much of a grid its tiles cover, the gaps between them included: 1 is all of it. */
function covered({ grid, gap, tiles }: { grid: Box; gap: number; tiles: Box[] }) {
  const area = (box: Box) => (box.width + gap) * (box.height + gap);
  return tiles.reduce((sum, tile) => sum + area(tile), 0) / area(grid);
}

const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.width - 1 &&
  b.x < a.x + a.width - 1 &&
  a.y < b.y + b.height - 1 &&
  b.y < a.y + a.height - 1;

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It has no box");
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
};

test("leaves no hole, whatever the sizes and the columns", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Closed");
  const grids = await measured(page);
  expect(grids.length).toBe(48);
  for (const each of grids) {
    expect(covered(each)).toBeCloseTo(1, 2);
    each.tiles.forEach((tile, i) => {
      expect(each.tiles.slice(i + 1).some((other) => overlap(tile, other))).toBe(false);
    });
  }
});

for (const [width, rows] of [
  [320, [1, 1, 1, 1, 1]],
  [700, [1, 2, 2]],
  [1100, [3, 2]],
] as const)
  test(`closes and keeps the order of the page, ${width}px wide`, { tag: "@engines" }, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    // Without a script: the server has worked it out.
    await open(page, "Five", { hydrate: "never" });
    const [five] = await measured(page);
    if (!five) throw new Error("There is no grid");
    expect(covered(five)).toBeCloseTo(1, 2);
    // From row to row, and in each from its start: as they are written.
    const read = [...five.tiles].sort((a, b) => a.y - b.y || a.x - b.x);
    expect(read).toEqual(five.tiles);
    const tops = [...new Set(five.tiles.map(({ y }) => Math.round(y)))];
    expect(tops.map((top) => five.tiles.filter(({ y }) => Math.round(y) === top).length)).toEqual(
      rows,
    );
    expect(five.grid.width).toBeCloseTo(width, 0);
  });

test("follows a plan for each width without a script", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 600 });
  await open(page, "Drawn", { hydrate: "never" });
  const at = async (area: string) => {
    const { x, y, right, bottom } = await box(page.getByTestId(area));
    return [x, y, right, bottom].map(Math.round);
  };
  const third = (1200 - 20) / 3;
  expect(await at("b")).toEqual([0, 0, Math.round(third), 210]);
  expect(await at("a")).toEqual([Math.round(third + 10), 0, 1200, 100]);
  expect(await at("c")).toEqual([Math.round(third + 10), 110, 1200, 210]);
  await page.setViewportSize({ width: 700, height: 600 });
  expect(await at("a")).toEqual([0, 0, 345, 100]);
  expect(await at("b")).toEqual([355, 0, 700, 100]);
  expect(await at("c")).toEqual([0, 110, 700, 210]);
  // Below the first plan they are one column, in the order of the page.
  await page.setViewportSize({ width: 500, height: 600 });
  const [a, b, c] = [await at("a"), await at("b"), await at("c")];
  expect([a, b, c].map(([x, , right]) => [x, right])).toEqual(Array(3).fill([0, 500]));
  expect(b?.[1]).toBeGreaterThan(a?.[1] ?? 0);
  expect(c?.[1]).toBeGreaterThan(b?.[1] ?? 0);
});

for (const [size, width] of [
  ["100%", 320],
  ["200%", 1280],
] as const)
  test(`cuts no words, ${width}px wide with letters of ${size}`, { tag: "@engines" }, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page, "Words");
    await page.evaluate((fontSize) => {
      document.documentElement.style.fontSize = fontSize;
    }, size);
    const tiles = page.locator("[data-slot=bento-tile]");
    await expect(tiles).toHaveCount(4);
    for (const tile of await tiles.all()) {
      const [outer, words] = [
        await box(tile),
        await box(tile.locator("[data-slot=bento-tile-text]")),
      ];
      expect(words.y).toBeGreaterThanOrEqual(outer.y - 0.5);
      expect(words.bottom).toBeLessThanOrEqual(outer.bottom + 0.5);
      const wider = await tile
        .locator("[data-slot=bento-tile-text]")
        .evaluate((element) => element.scrollWidth - element.clientWidth);
      expect(wider).toBeLessThanOrEqual(0);
    }
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(wide).toBeLessThanOrEqual(width);
  });

test("opens its link wherever it is pressed, but for a button of its own", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 1400 });
  await open(page, "Linked");
  for (const placement of ["top", "bottom", "side", "behind"]) {
    const tile = page.getByTestId(placement);
    await tile.getByRole("button", { name: "Save" }).click();
    await expect(tile.getByRole("status")).toHaveText("1");
    await expect(page).not.toHaveURL(new RegExp(`#${placement}$`));
    // On the picture, in the corner at which there are no words.
    const media = await box(tile.locator("[data-slot=bento-tile-media]"));
    await page.mouse.click(media.right - 12, media.y + 12);
    await expect(page).toHaveURL(new RegExp(`#${placement}$`));
  }
});

test("brightens the picture of a tile that leads somewhere, under the pointer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 1400 });
  await open(page, "Linked");
  const media = page.getByTestId("top").locator("[data-slot=bento-tile-media]");
  await expect(media).toHaveCSS("filter", "none");
  await page.getByTestId("top").hover({ position: { x: 40, y: 40 } });
  await expect(media).toHaveCSS("filter", "brightness(1.05)");
});

test("draws the ring of its link round the tile", async ({ page }) => {
  await open(page, "Five");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "One", exact: true })).toBeFocused();
  const ring = await page
    .locator("[data-slot=bento-tile]")
    .first()
    .evaluate((element) => getComputedStyle(element).outlineStyle);
  expect(ring).not.toBe("none");
});

test("fills the media with a picture, and leaves a chart its height", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 1000 });
  await open(page, "Media");
  const [large, picture, words] = [
    await box(page.getByTestId("lg")),
    await box(page.getByTestId("picture")),
    await box(page.getByTestId("lg").locator("[data-slot=bento-tile-text]")),
  ];
  // All that the words leave, within the line around the tile.
  expect(picture.width).toBeCloseTo(large.width - 2, 0);
  expect(picture.y).toBeCloseTo(large.y + 1, 0);
  expect(picture.bottom).toBeCloseTo(words.y, 0);
  expect(words.bottom).toBeCloseTo(large.bottom - 1, 0);

  const [low, high] = [await box(page.getByTestId("low")), await box(page.getByTestId("high"))];
  expect((await box(page.getByTestId("chart-20"))).height).toBeCloseTo(20, 0);
  expect((await box(page.getByTestId("chart-20"))).bottom).toBeCloseTo(low.bottom - 1, 0);
  // The row has grown with the higher one, and the one beside it too.
  expect((await box(page.getByTestId("chart-240"))).height).toBeCloseTo(240, 0);
  expect(high.height).toBeGreaterThan(240);
  expect(low.height).toBeCloseTo(high.height, 0);

  const [wide, beside] = [
    await box(page.getByTestId("wide")),
    await box(page.getByTestId("beside")),
  ];
  expect(beside.height).toBeCloseTo(wide.height - 2, 0);
  expect(beside.width).toBeCloseTo((wide.width - 2) / 2, 0);
  expect(beside.right).toBeCloseTo(wide.right - 1, 0);
  // Too narrow for the two: at least ten rems, below the words.
  const [narrow, below] = [
    await box(page.getByTestId("narrow")),
    await box(page.getByTestId("below")),
  ];
  expect(below.height).toBeGreaterThanOrEqual(160);
  expect(below.width).toBeCloseTo(narrow.width - 2, 0);
  expect(below.bottom).toBeCloseTo(narrow.bottom - 1, 0);
});

test("stands at the other side on a page that runs from right to left", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 1000 });
  await open(page, "Media", { dir: "rtl" });
  const [wide, beside] = [
    await box(page.getByTestId("wide")),
    await box(page.getByTestId("beside")),
  ];
  expect(beside.x).toBeCloseTo(wide.x + 1, 0);
});

for (const dark of [false, true])
  test(`can be read on a white picture, ${dark ? "dark" : "light"}`, { tag: "@engines" }, async ({
    page,
  }) => {
    for (const width of [320, 1000]) {
      await page.setViewportSize({ width, height: 1100 });
      await open(page, "Behind", { dark });
      const words = page.locator("[data-slot=bento-tile-text] :is(h3,p)");
      const found = await contrastNextToText(page, words, [0]);
      expect(found).toHaveLength(9);
      for (const contrast of found) expect(contrast).toBeGreaterThanOrEqual(4.5);
    }
  });

for (const dark of [false, true])
  test(`can be read on the brand's colour, ${dark ? "dark" : "light"}`, async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 600 });
    await open(page, "Brand", { dark });
    const words = page.locator("[data-slot=bento-tile-text] :is(h3,b,p:not(:has(span)),p>span)");
    const found = await contrastNextToText(page, words, [0]);
    expect(found).toHaveLength(9);
    for (const contrast of found) expect(contrast).toBeGreaterThanOrEqual(4.5);
  });

test("goes by the panel it stands in, and fills what a row leaves it", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, "Room");
  const [first, second] = await page.getByTestId("inside").locator("> *").all();
  if (!first || !second) throw new Error("There are no tiles");
  // The window has room for four columns, the panel for one.
  expect((await box(first)).width).toBeCloseTo(500, 0);
  expect((await box(second)).y).toBeGreaterThan((await box(first)).y);
  expect((await box(page.getByTestId("row"))).width).toBeCloseTo(500, 0);
});

for (const width of [320, 1280])
  test(`stays where the server's page has it, ${width}px wide`, { tag: "@engines" }, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const scene of ["Five", "Drawn", "Words"]) {
      await open(page, scene, { hydrate: "never" });
      const before = await measured(page);
      await open(page, scene);
      expect(await measured(page)).toEqual(before);
    }
  });
