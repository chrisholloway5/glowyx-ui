import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("photo-grid");

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const boxes = (page: Page): Promise<Box[]> =>
  page.locator("[data-slot=photo-grid-frame]").evaluateAll((all) =>
    all.map((frame) => {
      const { x, y, width, height } = frame.getBoundingClientRect();
      return { x, y, width, height };
    }),
  );

/** The photos in their rows, from top to bottom. */
const rowsOf = (all: Box[]) => {
  const rows = new Map<number, Box[]>();
  for (const box of all) {
    const top = Math.round(box.y);
    rows.set(top, [...(rows.get(top) ?? []), box]);
  }
  return [...rows.values()];
};
const photo = (page: Page, at: number) => page.locator("[data-slot=photo-grid-frame]").nth(at - 1);
const check = (page: Page, at: number) =>
  page.getByRole("checkbox", { name: `Select Photo number ${at}`, exact: true });
const told = (page: Page) => page.locator("output");

for (const width of [320, 700, 1100])
  test(`the stylesheet alone lays out the rows, ${width}px wide`, { tag: "@engines" }, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page, "Rows", { hydrate: "never" });
    const all = await boxes(page);
    const rows = rowsOf(all);
    const room = width - 32;
    // In the order in which they are written.
    expect(rows.flat()).toEqual(all);
    for (const [at, row] of rows.entries()) {
      const heights = row.map(({ height }) => height);
      expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(0.5);
      const end = Math.max(...row.map((box) => box.x + box.width));
      const isLast = at === rows.length - 1;
      if (isLast) expect(heights[0]).toBeCloseTo(150, 0);
      else {
        expect(end).toBeCloseTo(16 + room, 0);
        // A panorama has a row of its own and is lower. None is a giant.
        if (row.length > 1) expect(heights[0]).toBeGreaterThanOrEqual(149.5);
        expect(heights[0]).toBeLessThanOrEqual(300.5);
      }
    }
    // No size counts as 3 by 2, and a tower as 9 by 16.
    const ratio = ({ width, height }: Box) => width / height;
    const isWhole = (box: Box | undefined): box is Box => !!box && box.height < 299;
    if (isWhole(all[8])) expect(ratio(all[8])).toBeCloseTo(1.5, 1);
    if (isWhole(all[6])) expect(ratio(all[6])).toBeCloseTo(9 / 16, 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });

test("a full last row has nothing below it", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Full");
  expect((await page.getByTestId("box").boundingBox())?.height).toBeCloseTo(200, 0);
  const [first, second] = await boxes(page);
  expect(second?.y).toBe(first?.y);
});

test("three squares stand beside each other on a phone, and more where there is room", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "Squares");
  const counts = async () => rowsOf(await boxes(page)).map(({ length }) => length);
  expect(await counts()).toEqual([3, 3, 3, 1]);
  await page.setViewportSize({ width: 1100, height: 700 });
  expect(await counts()).toEqual([5, 5]);
  for (const { width, height } of await boxes(page)) {
    expect(width).toBeCloseTo(height, 0);
    expect(width).toBeGreaterThan(200);
  }
});

for (const scene of ["Rows", "Captions", "Select"])
  test(`nothing jumps when React wakes the page: ${scene}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await open(page, scene, { hydrate: 300 });
    const before = await boxes(page);
    const after = await page.getByTestId("after").boundingBox();
    await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
    expect(await boxes(page)).toEqual(before);
    expect(await page.getByTestId("after").boundingBox()).toEqual(after);
  });

test("hundreds have their room, though the browser leaves out those out of sight", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await open(page, "Many");
  const all = await boxes(page);
  expect(all).toHaveLength(300);
  for (const row of rowsOf(all).slice(0, -1)) {
    if (row.length > 1) expect(row[0]?.height).toBeGreaterThanOrEqual(99.5);
  }
  await photo(page, 290).scrollIntoViewIfNeeded();
  await photo(page, 290).click();
  await expect(check(page, 290)).toBeChecked();
  // Firefox rounds a little differently at each place to which one scrolls.
  const changes = (await boxes(page)).map(({ height }, at) => height - (all[at]?.height ?? 0));
  expect(Math.max(...changes.map(Math.abs))).toBeLessThan(0.1);
});

test("a caption comes with the pointer and with the focus", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Captions");
  const caption = page.locator("[data-slot=photo-grid-caption]").first();
  await expect(caption).toHaveCSS("opacity", "0");
  await photo(page, 1).hover();
  await expect(caption).toHaveCSS("opacity", "1");
  await page.mouse.move(0, 0);
  await expect(caption).toHaveCSS("opacity", "0");
  await page.getByRole("link", { name: "Photo number 1", exact: true }).focus();
  await page.keyboard.press("Shift");
  await expect(caption).toHaveCSS("opacity", "1");
});

test("a press opens it large, and closing leads back to it", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Captions");
  const link = page.getByRole("link", { name: "Photo number 3", exact: true });
  await link.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Photos" });
  await expect(dialog.getByRole("img", { name: "Photo number 3" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(link).toBeFocused();
});

test("the whole photo selects it, and Shift the run between two", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Select");
  await photo(page, 2).click();
  await expect(check(page, 2)).toBeChecked();
  await photo(page, 5).click({ modifiers: ["Shift"] });
  await expect(told(page)).toHaveText("p2 p3 p4 p5");
  await photo(page, 4).click();
  await expect(told(page)).toHaveText("p2 p3 p5");
  await check(page, 6).focus();
  await page.keyboard.press("Space");
  await expect(told(page)).toHaveText("p2 p3 p5 p6");
  // Nothing on the page is marked as text.
  expect(await page.evaluate(() => getSelection()?.toString())).toBe("");
});

test("where a photo leads somewhere, only its checkbox selects it", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Links");
  const box = await check(page, 2).boundingBox();
  if (!box) throw new Error("It has no box");
  // A little beside the box is still on it.
  await page.mouse.click(box.x - 6, box.y + 10);
  await expect(told(page)).toHaveText("p2");
  await photo(page, 2).click();
  await expect(page).toHaveURL(/#p2$/);
  await expect(told(page)).toHaveText("p2");
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

  test("the captions are always there", async ({ page }) => {
    await open(page, "Captions");
    await expect(page.locator("[data-slot=photo-grid-caption]").first()).toHaveCSS("opacity", "1");
  });
});
