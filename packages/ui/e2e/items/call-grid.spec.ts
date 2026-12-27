import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/call-grid.fixture");

const list = (page: Page, name: string) => page.getByRole("list", { name });
const boxes = (within: Locator) =>
  within.getByRole("listitem").evaluateAll((items) =>
    items.map((item) => {
      const { left, top, right, bottom, width, height } = item.getBoundingClientRect();
      return { left, top, right, bottom, width, height };
    }),
  );
const boxOf = async (part: Locator) => {
  const box = await part.boundingBox();
  if (!box) throw new Error("It isn't drawn.");
  return box;
};
/** How many tiles each row has. */
const rows = (tiles: { top: number }[]) => {
  const tops = tiles.map(({ top }) => Math.round(top));
  return [...new Set(tops)].map((top) => tops.filter((other) => other === top).length);
};

test("the columns follow the shape of the box", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const wide = await boxes(list(page, "Wide"));
  expect(rows(wide)).toEqual([3, 2]);
  expect(rows(await boxes(list(page, "Tall")))).toEqual([2, 2, 1]);

  // The tiles fill the box to its edges, and the last row stands in the middle.
  const box = await boxOf(page.getByTestId("wide"));
  expect(wide[2]?.right).toBeCloseTo(box.x + box.width, 0);
  expect(wide[4]?.bottom).toBeCloseTo(box.y + box.height, 0);
  const start = (wide[3]?.left ?? 0) - box.x;
  expect(start).toBeGreaterThan(100);
  expect(box.x + box.width - (wide[4]?.right ?? 0)).toBeCloseTo(start, 0);
});

test("without a height it is 16:9, and it never widens its column", async ({ page }) => {
  await open(page);
  const free = await boxOf(page.getByTestId("free"));
  expect(free.height).toBeCloseTo(450, 0);
  const column = await boxOf(page.getByTestId("columns").locator("[data-slot=call-grid]"));
  expect(column.width).toBeCloseTo(350, 0);
  expect(column.height).toBeCloseTo(500, 0);
});

test("a pinned tile grows and keeps the focus", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const live = list(page, "Live");
  await live.getByRole("button", { name: "Pin Person 2" }).focus();
  await page.keyboard.press("Enter");
  await expect(live.getByRole("button", { name: "Unpin Person 2" })).toBeFocused();
  // 200 ms later the tiles are where they belong, and not all of them in the same frame.
  await expect(async () => {
    const [first, large, last] = await boxes(live);
    expect(large?.width).toBeCloseTo(600, 0);
    expect(large?.height).toBeGreaterThan(280);
    expect(first?.top).toBeGreaterThan(large?.bottom ?? 0);
    expect(last?.top).toBeCloseTo(first?.top ?? 0, 0);
  }).toPass({ timeout: 5000 });
});

test("a camera goes on while its tile is pinned", async ({ page }) => {
  await open(page);
  const live = list(page, "Live");
  const video = live.locator("video");
  const time = () => video.evaluate((element: HTMLVideoElement) => element.currentTime);
  // Browsers start a silent film when it comes into view.
  await live.scrollIntoViewIfNeeded();
  await expect.poll(time).toBeGreaterThan(0.2);
  await video.evaluate((element) => {
    element.addEventListener("emptied", () => element.setAttribute("data-emptied", ""));
  });
  await live.getByRole("button", { name: "Pin Person 2" }).click();
  await expect(live.locator("[data-large] video")).toHaveCount(1);
  const then = await time();
  await expect.poll(time).toBeGreaterThan(then);
  await expect(video).not.toHaveAttribute("data-emptied");
});

test("the buttons of a tile come with the pointer or the focus", async ({ page }) => {
  await open(page);
  const wide = list(page, "Wide");
  const actions = wide.locator("[data-slot=call-tile-actions]").first();
  await expect(actions).toHaveCSS("opacity", "0");
  await wide.getByRole("listitem").first().hover();
  await expect(actions).toHaveCSS("opacity", "1");
  await page.mouse.move(1200, 5);
  await expect(actions).toHaveCSS("opacity", "0");
  await actions.getByRole("button").focus();
  await expect(actions).toHaveCSS("opacity", "1");
});

test("the buttons are smaller on a small tile, or on a phone they would hide the face", async ({
  page,
}) => {
  await open(page);
  await page.getByTestId("tall").evaluate((box) => {
    box.style.width = "200px";
  });
  const tall = list(page, "Tall");
  await tall.getByRole("button", { name: "Pin Person 2" }).focus();
  await page.keyboard.press("Enter");
  await expect(tall.locator("[data-large]")).toHaveCount(1);
  await expect(tall.getByRole("button", { name: "Pin Person 1" })).toHaveCSS("width", "24px");
  await expect(tall.getByRole("button", { name: "Pin Person 1" })).toHaveCSS("height", "24px");
  await expect(tall.getByRole("button", { name: "Unpin Person 2" })).toHaveCSS("width", "32px");
});

test("a strip that is too long is scrolled with the keyboard", async ({ page }) => {
  await open(page);
  const strip = list(page, "Strip");
  await expect(strip).toHaveAttribute("tabindex", "0");
  await strip.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => strip.evaluate((element) => element.scrollLeft)).toBeGreaterThan(20);
});

test.describe("reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("the tiles change places at once", async ({ page }) => {
    await open(page);
    const wide = list(page, "Wide");
    const moving = await wide.evaluate((element) => {
      element.querySelector("button")?.click();
      return new Promise<number>((done) =>
        requestAnimationFrame(() =>
          done([...element.children].flatMap((item) => item.getAnimations()).length),
        ),
      );
    });
    expect(moving).toBe(0);
    await expect(wide.locator("[data-large]")).toHaveCount(1);
  });
});
