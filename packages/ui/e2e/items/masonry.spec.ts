import { expect, type Page, test } from "@playwright/test";
import { masonryPlan } from "../../src/lib/masonry-plan.js";
import { itemPage } from "./page.js";

const { open } = itemPage("masonry");

interface Box {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Every card as it lies in the wall, in the order of the page. */
const boxes = (page: Page): Promise<Box[]> =>
  page
    .locator("[data-slot=masonry]")
    .first()
    .evaluate((wall) => {
      const from = wall.getBoundingClientRect();
      return [...wall.children].map((card) => {
        const { x, y, width, height } = card.getBoundingClientRect();
        const round = (value: number) => Math.round(value * 10) / 10;
        return {
          id: card.firstElementChild?.id ?? "",
          x: round(x - from.x),
          y: round(y - from.y),
          width: round(width),
          height: round(height),
        };
      });
    });

/** The columns, from the start, each with its cards from top to bottom. */
function columnsOf(all: Box[]): Box[][] {
  const columns = new Map<number, Box[]>();
  for (const box of all) {
    const at = Math.round(box.x);
    columns.set(at, [...(columns.get(at) ?? []), box]);
  }
  return [...columns.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, column]) => column.sort((a, b) => a.y - b.y));
}

/** No holes and no overlaps: below each card is its gap, and then the next one. */
function expectPacked(all: Box[], count: number, gap = 24) {
  const columns = columnsOf(all);
  expect(columns).toHaveLength(count);
  for (const column of columns) {
    let end = 0;
    for (const { y, height } of column) {
      expect(y).toBeCloseTo(end, 0);
      end = y + height + gap;
    }
  }
}

const overlaps = (all: Box[]) =>
  all.flatMap((a, i) =>
    all
      .slice(i + 1)
      .filter(
        (b) =>
          a.x < b.x + b.width - 1 &&
          b.x < a.x + a.width - 1 &&
          a.y < b.y + b.height - 1 &&
          b.y < a.y + a.height - 1,
      )
      .map((b) => `${a.id} and ${b.id}`),
  );
const placeOf = (all: Box[], id: string) => all.find((box) => box.id === id);
const press = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).evaluate((button: HTMLElement) => button.click());
/** Waits for what React has set off: two frames, and one more for what they set off. */
const settled = (page: Page) =>
  page.evaluate(async () => {
    for (let frame = 0; frame < 3; frame++)
      await new Promise((done) => requestAnimationFrame(done));
  });
/** Whether the browser packs grids itself. */
const packsItself = (page: Page) => page.evaluate(() => CSS.supports("display", "grid-lanes"));

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  // The browser reports a loop of a ResizeObserver only here, and not in the console.
  await page.addInitScript(() => {
    addEventListener("error", ({ message }) => console.error(message));
  });
});

test("packs the cards as browsers do that can do it themselves", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Three");
  await expect.poll(async () => columnsOf(await boxes(page)).length).toBe(3);
  await expect(async () => expectPacked(await boxes(page), 3)).toPass();
  const all = await boxes(page);
  const plan = masonryPlan(
    all.map(({ height }) => height),
    { count: 3, gap: 24, tolerance: 16 },
  );
  const step = (all[0]?.width ?? 0) + 24;
  expect(all.map(({ x }) => Math.round(x / step))).toEqual(plan.columns);
  for (const [at, { y }] of all.entries()) expect(y).toBeCloseTo(plan.tops[at] ?? -1, 0);
  // What follows begins right below the longest column.
  const wall = await page.locator("[data-slot=masonry]").boundingBox();
  const end = Math.max(...all.map(({ y, height }) => y + height));
  expect(wall?.height).toBeCloseTo(end, 0);
});

test("deals them out in turn, also when that is asked for later", { tag: "@engines" }, async ({
  page,
}) => {
  for (const scene of ["Turns", "Three"]) {
    await open(page, scene);
    if (scene === "Three") await press(page, "Deal out");
    await expect(async () => {
      const all = await boxes(page);
      expectPacked(all, 3);
      const step = (all[0]?.width ?? 0) + 24;
      expect(all.map(({ x }) => Math.round(x / step))).toEqual(all.map((_, at) => at % 3));
    }).toPass();
  }
});

test("one that grows moves only what is below it", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Three");
  await expect(async () => expectPacked(await boxes(page), 3)).toPass();
  const before = await boxes(page);
  await press(page, "Grow");
  await expect(async () => {
    const after = await boxes(page);
    expect(placeOf(after, "c2")?.height).toBe(260);
    expectPacked(after, 3);
  }).toPass();
  const after = await boxes(page);
  const grown = placeOf(before, "c2");
  for (const [at, box] of before.entries()) {
    const isBelow = box.x === grown?.x && box.y > grown.y;
    expect(after[at]?.x).toBe(box.x);
    expect(after[at]?.y).toBeCloseTo(box.y + (isBelow ? 60 : 0), 0);
  }
});

test("a new one at the end moves none, and one that goes lets the rest close up", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Three");
  await expect(async () => expectPacked(await boxes(page), 3)).toPass();
  const before = await boxes(page);
  await press(page, "Add");
  await expect(async () => {
    const after = await boxes(page);
    expect(after).toHaveLength(15);
    expectPacked(after, 3);
    expect(after.slice(0, 14)).toEqual(before);
  }).toPass();
  await press(page, "Remove");
  await expect(async () => {
    const after = await boxes(page);
    expect(after).toHaveLength(14);
    expectPacked(after, 3);
    expect(after.slice(0, 2)).toEqual(before.slice(0, 2));
  }).toPass();
});

test("what is far below the window is packed anew when something above grows", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Long");
  await expect(async () => expectPacked(await boxes(page), 3)).toPass();
  const before = await boxes(page);
  await press(page, "Grow");
  await expect(async () => {
    const after = await boxes(page);
    expect(placeOf(after, "c2")?.height).toBe(260);
    expectPacked(after, 3);
    const top = (await page.locator("[data-slot=masonry]").boundingBox())?.y ?? 0;
    for (const [at, box] of before.entries())
      if (box.y + top < 900) expect(after[at]?.x).toBe(box.x);
  }).toPass();
  const after = await boxes(page);
  const ends = columnsOf(after).map((column) => {
    const last = column.at(-1);
    return (last?.y ?? 0) + (last?.height ?? 0);
  });
  // The columns are about as long as each other: no longer than one card apart.
  expect(Math.max(...ends) - Math.min(...ends)).toBeLessThan(264);
});

test("other columns keep the elements, with the focus and what was typed", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Steps");
  // 1000 px are less than lg.
  await expect(async () => expectPacked(await boxes(page), 2)).toPass();
  const field = page.getByRole("textbox", { name: "Note c5", exact: true });
  await field.fill("Rope for the red boat");
  for (const [width, count] of [
    [1200, 3],
    [500, 1],
    [1200, 3],
    [800, 2],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await expect(async () => {
      const all = await boxes(page);
      expectPacked(all, count);
      // None of them is in a column that the grid had to add.
      const wall = (width - 32 - 24 * (count - 1)) / count;
      for (const box of all) expect(box.width).toBeCloseTo(wall, 0);
    }).toPass();
    await expect(field).toHaveValue("Rope for the red boat");
    await expect(field).toBeFocused();
  }
});

test("sees one more column though the cards stay as wide as they were", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "ByWidth");
  // Two of 240 and their gap, then three of 240 and two gaps.
  await press(page, "Narrow");
  await expect(async () => expectPacked(await boxes(page), 1)).toPass();
  await page.getByTestId("frame").evaluate((frame) => {
    frame.style.width = "536px";
  });
  await expect(async () => expectPacked(await boxes(page), 2)).toPass();
  expect((await boxes(page))[0]?.width).toBe(240);
  await page.getByTestId("frame").evaluate((frame) => {
    frame.style.width = "800px";
  });
  await expect(async () => expectPacked(await boxes(page), 3)).toPass();
  expect((await boxes(page))[0]?.width).toBe(240);
});

test("waits while it is hidden", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Three");
  await expect(async () => expectPacked(await boxes(page), 3)).toPass();
  await press(page, "Hide or show");
  await press(page, "Grow");
  await press(page, "Put first");
  await expect(page.getByTestId("after")).toBeInViewport();
  await press(page, "Hide or show");
  await expect(async () => {
    const all = await boxes(page);
    expect(all).toHaveLength(15);
    expect(placeOf(all, "c2")?.height).toBe(260);
    expectPacked(all, 3);
  }).toPass();
});

test("without a script all cards are there, and none lies on another", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Three", { hydrate: "never" });
  const all = await boxes(page);
  expect(overlaps(all)).toEqual([]);
  expect(all.slice(0, 3).map(({ y }) => y)).toEqual([0, 0, 0]);
  if (await packsItself(page)) expectPacked(all, 3);
});

test("with good guesses the server packs them, and nothing moves later", {
  tag: "@engines",
}, async ({ page }) => {
  for (const [width, count] of [
    [1200, 3],
    [800, 2],
    [320, 1],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await open(page, "Guessed", { hydrate: "never" });
    const first = await boxes(page);
    expectPacked(first, count);
    const end = await page.getByTestId("after").boundingBox();
    await open(page, "Guessed");
    await settled(page);
    const later = await boxes(page);
    expectPacked(later, count);
    for (const [at, { x, y }] of first.entries()) {
      expect(later[at]?.x).toBe(x);
      expect(later[at]?.y).toBeCloseTo(y, 0);
    }
    expect((await page.getByTestId("after").boundingBox())?.y).toBeCloseTo(end?.y ?? 0, 0);
  }
});

test("with bad guesses none lies on another, and later each only moves up", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Misjudged", { hydrate: "never" });
  const first = await boxes(page);
  expect(overlaps(first)).toEqual([]);
  await open(page, "Misjudged");
  await expect(async () => expectPacked(await boxes(page), 3)).toPass();
  if (await packsItself(page)) return;
  for (const [at, { x, y }] of (await boxes(page)).entries()) {
    expect(first[at]?.x).toBe(x);
    expect(first[at]?.y).toBeGreaterThan(y - 1);
  }
});

test("nothing moves when React wakes the page, where the browser packs it or in one column", {
  tag: "@engines",
}, async ({ page }) => {
  for (const width of [320, 1200]) {
    await page.setViewportSize({ width, height: 900 });
    await open(page, "Steps", { hydrate: 300 });
    const before = await boxes(page);
    const after = await page.getByTestId("after").boundingBox();
    await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
    await settled(page);
    if (width > 320 && !(await packsItself(page))) continue;
    expect(await boxes(page)).toEqual(before);
    expect(await page.getByTestId("after").boundingBox()).toEqual(after);
  }
});

test("on paper none lies on another", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Three");
  await expect(async () => expectPacked(await boxes(page), 3)).toPass();
  await page.emulateMedia({ media: "print" });
  await page.setViewportSize({ width: 600, height: 900 });
  const all = await boxes(page);
  expect(overlaps(all)).toEqual([]);
  expect(columnsOf(all)).toHaveLength(3);
  // Rows as high as their highest card, or packed for the paper by the browser itself.
  if (await packsItself(page)) expectPacked(all, 3);
  else expect(all[3]?.y).toBeGreaterThanOrEqual((all[1]?.height ?? 0) + 23.5);
});

test("begins at the right on a page that reads from there", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Three", { dir: "rtl" });
  await expect(async () => expectPacked(await boxes(page), 3)).toPass();
  const [first, second] = await boxes(page);
  expect(first?.x).toBeGreaterThan(second?.x ?? 0);
});

test("two cards in four columns stand at the start", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Few");
  await expect(async () => expectPacked(await boxes(page), 2)).toPass();
  const [first, second] = await boxes(page);
  expect(first?.x).toBe(0);
  expect(second?.x).toBeCloseTo((first?.width ?? 0) + 24, 0);
  expect(first?.width).toBeCloseTo((968 - 72) / 4, 0);
});

test("takes cards as children, a link as wide as its column, and leaves no room for nothing", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Plain");
  await expect(page.getByRole("listitem")).toHaveCount(3);
  await expect(async () => {
    const [one, , two, three] = await boxes(page);
    expect(one).toMatchObject({ x: 0, y: 0, height: 100, width: 476 });
    expect(two).toMatchObject({ x: 492, y: 0, height: 40 });
    expect(three).toMatchObject({ x: 492, y: 56, height: 60 });
  }).toPass();
  const link = await page.getByRole("link", { name: "One" }).boundingBox();
  expect(link?.width).toBe(476);
});

test("a class of the app hides it, and in a row it takes the room that is left", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Hidden");
  await expect(page.getByText("Nobody sees it")).toBeHidden();
  const beside = page.getByTestId("beside");
  await expect(beside).toHaveCSS("width", "752px");
});

test.describe("with motion", () => {
  const moving = (page: Page) =>
    page.locator("[data-slot=masonry]").evaluate((wall) =>
      [...wall.children].flatMap((card) =>
        card.getAnimations().map((animation) => ({
          id: card.firstElementChild?.id,
          kind: animation instanceof CSSTransition ? animation.transitionProperty : "glide",
        })),
      ),
    );

  test("those that stay glide, and a new one fades in", { tag: "@engines" }, async ({ page }) => {
    await open(page, "Glides");
    await expect(async () => expectPacked(await boxes(page), 3)).toPass();
    await expect.poll(() => moving(page)).toEqual([]);
    // Held in its first frame, however slow the computer is.
    await page.evaluate(() => {
      const { animate } = Element.prototype;
      Element.prototype.animate = function (...given) {
        const animation = animate.apply(this, given);
        animation.pause();
        return animation;
      };
    });
    const before = await boxes(page);
    await press(page, "Put first");
    await expect.poll(async () => (await moving(page)).length).toBeGreaterThan(8);
    const after = await boxes(page);
    // They begin where they were.
    for (const { id, x, y } of before) {
      expect(placeOf(after, id)?.x).toBeCloseTo(x, 0);
      expect(placeOf(after, id)?.y).toBeCloseTo(y, 0);
    }
  });

  test("nothing glides with reduced motion", { tag: "@engines" }, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "Glides");
    await expect(async () => expectPacked(await boxes(page), 3)).toPass();
    await press(page, "Put first");
    await expect(async () => {
      expect(await boxes(page)).toHaveLength(15);
      expectPacked(await boxes(page), 3);
    }).toPass();
    expect(await moving(page)).toEqual([]);
  });
});
