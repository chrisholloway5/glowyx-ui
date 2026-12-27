import { expect, type Page, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

const { open } = itemPage("sideways-scroll");
testEffectPage("sideways-scroll", open, { scene: "Row" });

test.use({ viewport: { width: 1000, height: 600 } });

const frames = (page: Page) =>
  page.evaluate(async () => {
    for (let i = 0; i < 4; i++) await new Promise((done) => requestAnimationFrame(done));
  });
const jump = async (page: Page, top: number) => {
  await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), top);
  await frames(page);
};
const moved = (page: Page) => page.locator("[data-moved]");
/** Where something is on the screen. */
const boxOf = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => {
    const { left, right, top, bottom, height } = el.getBoundingClientRect();
    return { left, right, top, bottom, height };
  });
const list = "[data-glowyx-sideways-scroll] ul";
const stage = "[data-sideways-scroll-stage]";
/** The row's way: 6 × 400 and 5 × 24, less the room of 952. */
const over = 2520 - 952;
/** The heading of 40 and 24, the row of 300 with 2 × 8 less 2 × 8, the line of 2 and 24. */
const height = 390;
const start = 300 - (600 - height) / 2;

test("the row stays in the middle and goes sideways with the page", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Row");
  await jump(page, start);
  await expect(moved(page)).toHaveCount(1);
  for (const way of [0, 400, 1000, over]) {
    await jump(page, start + way);
    const row = await boxOf(page, "#item-1");
    expect(row.left, `after ${way}`).toBeCloseTo(24 - way, 0);
    expect((await boxOf(page, stage)).top, `after ${way}`).toBeCloseTo(105, 0);
  }
  // The last one is seen whole when the row lets go, and goes no further.
  expect((await boxOf(page, "#item-6")).right).toBeCloseTo(976, 0);
  await jump(page, start + over + 100);
  expect((await boxOf(page, "#item-6")).right).toBeCloseTo(976, 0);
  expect((await boxOf(page, stage)).top).toBeCloseTo(5, 0);
});

test("a bar at the top and scroll-padding change nothing about the pace", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Row", { head: "Bar" });
  // In the middle of what the bar leaves.
  const top = 80 + (520 - height) / 2;
  await jump(page, 300 - top + 700);
  expect((await boxOf(page, stage)).top).toBeCloseTo(top, 0);
  expect((await boxOf(page, "#item-1")).left).toBeCloseTo(24 - 700, 0);
});

test("twice the pace is half the way", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Quick");
  await jump(page, start + over / 2);
  expect((await boxOf(page, "#item-6")).right).toBeCloseTo(976, 0);
});

test("the end is reached where nothing follows", { tag: "@engines" }, async ({ page }) => {
  await open(page, "AtTheEnd");
  await jump(page, start);
  await jump(page, 99_999);
  expect((await boxOf(page, "#item-6")).right).toBeCloseTo(976, 0);
  expect((await boxOf(page, stage)).top).toBeCloseTo(105, 0);
});

test("from right to left it ends at the last item", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Row", { dir: "rtl" });
  await jump(page, start + 400);
  expect((await boxOf(page, "#item-1")).right).toBeCloseTo(976 + 400, 0);
  await jump(page, start + over);
  expect((await boxOf(page, "#item-6")).left).toBeCloseTo(24, 0);
});

test("each item is told once, the first and the last too", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Row");
  for (let way = 0; way <= over + 100; way += 100) await jump(page, start + way);
  expect(await page.evaluate(() => window.passed)).toEqual([1, 2, 3, 4, 5]);
});

test("items as wide as the row", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Fill");
  await jump(page, start + 952 + 24);
  const { left, right } = await boxOf(page, "#item-2");
  expect([left, right].map(Math.round)).toEqual([24, 976]);
});

for (const [name, scene, size, media] of [
  ["when everything fits", "Fits", {}, {}],
  ["when an item is higher than the window", "Tall", {}, {}],
  ["in a low window", "Row", { height: 460 }, {}],
  ["in a narrow window", "Row", { width: 700 }, {}],
  ["with reduced motion", "Row", {}, { reducedMotion: "reduce" }],
  ["inside something that hides what doesn't fit", "Cut", {}, {}],
] as const) {
  test(`nothing is held ${name}`, { tag: "@engines" }, async ({ page }) => {
    await page.emulateMedia(media);
    await page.setViewportSize({ width: 1000, height: 600, ...size });
    await open(page, scene);
    for (const top of [0, 50, 200]) await jump(page, top);
    await expect(moved(page)).toHaveCount(0);
    const { height } = await boxOf(page, stage);
    expect((await boxOf(page, "[data-testid=section]")).height).toBeCloseTo(height, 0);
  });
}

test("a swiped row is a stop of the Tab key, and arrow keys scroll it", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, "Row");
  await page.getByRole("link", { name: "To item 4" }).focus();
  await page.keyboard.press("Tab");
  const row = page.getByRole("group", { name: "Harbours" });
  await expect(row).toBeFocused();
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
  await expect.poll(() => row.evaluate((el) => el.scrollLeft)).toBeGreaterThan(40);
});

test("Tab shows every link, on the way down and back up", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Row");
  await jump(page, start);
  await jump(page, 0);
  const seen = () =>
    page.evaluate(() => {
      const { left, right, top, bottom } = (
        document.activeElement as HTMLElement
      ).getBoundingClientRect();
      return left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight;
    });
  const name = () => page.evaluate(() => document.activeElement?.textContent);
  await page.getByRole("link", { name: "To item 4" }).focus();
  for (let i = 1; i <= 6; i++) {
    await page.keyboard.press("Tab");
    expect(await name()).toBe(`Port of item-${i}`);
    await expect.poll(seen, `item ${i}`).toBe(true);
  }
  await page.keyboard.press("Tab");
  expect(await name()).toBe("After");
  await expect.poll(seen).toBe(true);
  for (let i = 6; i >= 1; i--) {
    await page.keyboard.press("Shift+Tab");
    expect(await name()).toBe(`Port of item-${i}`);
    await expect.poll(seen, `item ${i}, back`).toBe(true);
  }
});

test("a link leads to its item, and does so again", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Row");
  await jump(page, start);
  for (const from of [50, 0]) {
    await jump(page, from);
    await page.getByRole("link", { name: "To item 4" }).click();
    await expect.poll(async () => Math.round((await boxOf(page, "#item-4")).left)).toBeLessThan(60);
    const { left, right } = await boxOf(page, "#item-4");
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(1000);
    expect((await boxOf(page, stage)).top).toBeCloseTo(105, 0);
  }
});

test("another size of the window keeps the item", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Row");
  await jump(page, start);
  await jump(page, start + 1000);
  const index = () => page.evaluate(() => window.passed.at(-1));
  const before = await index();
  const inView = async () => {
    const { left, right, top } = await boxOf(page, `#item-${(before ?? 0) + 1}`);
    return left < (page.viewportSize()?.width ?? 0) && right > 0 && top > 0 && top < 600;
  };
  for (const width of [1200, 700, 1000]) {
    await page.setViewportSize({ width, height: 600 });
    await expect(moved(page)).toHaveCount(width > 768 ? 1 : 0);
    await frames(page);
    expect(await index(), `at ${width}`).toBe(before);
    expect(await inView(), `at ${width}`).toBe(true);
  }
});

test("the row waits until it is held, also when more has come above it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Grows");
  await expect(moved(page)).toHaveCount(1);
  await page.getByRole("button", { name: "More" }).click();
  // 400 more than `start` in a page with 700 before the row.
  const begin = 700 + 400 - 105;
  for (const [top, left] of [
    [begin - 300, 24],
    [begin, 24],
    [begin + 500, 24 - 500],
  ] as const) {
    await jump(page, top);
    expect((await boxOf(page, "#item-1")).left, `at ${top}`).toBeCloseTo(left, 0);
  }
});

test("more above it leaves people at their item", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Grows");
  await jump(page, 700 - 105);
  await jump(page, 700 - 105 + 500);
  await page.getByRole("button", { name: "More" }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1400);
  await frames(page);
  expect((await boxOf(page, "#item-1")).left).toBeCloseTo(24 - 500, 0);
  expect((await boxOf(page, stage)).top).toBeCloseTo(105, 0);
});

test("a link that was followed in the swiped row isn't followed again in the moved one", {
  tag: "@engines",
}, async ({ page }) => {
  // The row is below the window at the start, so that nobody is at an item of it then.
  await open(page, "Below");
  await expect(moved(page)).toHaveCount(1);
  await page.setViewportSize({ width: 700, height: 600 });
  await expect(moved(page)).toHaveCount(0);
  await page.getByRole("link", { name: "To item 4" }).click();
  await jump(page, 0);
  await page.setViewportSize({ width: 1000, height: 600 });
  await expect(moved(page)).toHaveCount(1);
  await frames(page);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("a heading without a space breaks", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page, "LongWord");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("nothing jumps when the script comes", { tag: "@engines" }, async ({ page }) => {
  for (const [width, scene, holds] of [
    [320, "Row", false],
    // What follows is out of sight.
    [1000, "Below", true],
  ] as const) {
    await page.setViewportSize({ width, height: 600 });
    await open(page, scene, { hydrate: 600 });
    const look = async () => [
      await boxOf(page, stage),
      await boxOf(page, "#item-1"),
      await page.evaluate(() => [scrollY, document.documentElement.scrollWidth]),
    ];
    const before = await look();
    await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
    await frames(page);
    expect(await look(), `${width}`).toEqual(before);
    await expect(moved(page)).toHaveCount(holds ? 1 : 0);
  }
});

test("what follows stays while it is in sight, until the page is scrolled", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 900 });
  await open(page, "Row", { hydrate: 600 });
  const before = await boxOf(page, "[data-testid=after]");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await frames(page);
  expect(await boxOf(page, "[data-testid=after]")).toEqual(before);
  await jump(page, 30);
  await expect(moved(page)).toHaveCount(1);
});

test("a page that opens behind it stays there", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Row", { hydrate: 700 });
  await page.evaluate(() => scrollTo({ top: 720, behavior: "instant" }));
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await frames(page);
  expect(await page.evaluate(() => scrollY)).toBe(720);
  await expect(moved(page)).toHaveCount(0);
  // Once it has gone out of sight below, it has its way.
  for (let top = 700; top >= 0; top -= 100) await jump(page, top);
  await expect(moved(page)).toHaveCount(1);
});

test("it finds its way when it is shown later", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Opened");
  await page.getByRole("button", { name: "Open" }).click();
  // It measures itself in the next frame. Scrolled before that, it would stay as the server drew it.
  await expect(moved(page)).toHaveCount(1);
  await jump(page, 200);
  await jump(page, 500);
  await expect(moved(page)).toHaveCount(1);
  await jump(page, 99_999);
  expect((await boxOf(page, list)).left).toBeLessThan(-1000);
});

test("the wheel stays the page's", async ({ page }) => {
  await open(page, "Row");
  await page.evaluate(() => {
    addEventListener("wheel", (event) => {
      document.documentElement.dataset.wheel = String(event.defaultPrevented);
    });
  });
  await jump(page, start + 200);
  await page.mouse.move(500, 300);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(start + 400);
  await expect(page.locator("html")).toHaveAttribute("data-wheel", "false");
});

test("all items are on paper", async ({ page }) => {
  await open(page, "Row");
  await jump(page, start + 600);
  await page.emulateMedia({ media: "print" });
  const boxes = await page
    .locator("[data-sideways-scroll-item]")
    .evaluateAll((all) => all.map((el) => el.getBoundingClientRect()));
  for (const { left, right } of boxes) {
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(1000);
  }
});

test("the light goes with a swiped row, and tells its items", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, "Row");
  const row = page.locator("[data-sideways-scroll-frame]");
  const light = () => boxOf(page, "[data-sideways-scroll-light]");
  expect((await light()).left).toBeCloseTo(24, 0);
  await row.evaluate((el) => el.scrollTo({ left: 99_999, behavior: "instant" }));
  await expect.poll(async () => Math.round((await light()).right)).toBe(366);
  expect(await page.evaluate(() => window.passed.at(-1))).toBe(5);
});

test("without a heading the row fits in a window of its own height", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Bare");
  await jump(page, 300);
  await expect(moved(page)).toHaveCount(1);
  // 574 for the items, 24 and 2 for the line.
  const { top, height } = await boxOf(page, stage);
  expect([top, height].map(Math.round)).toEqual([0, 600]);
  expect((await boxOf(page, "[data-testid=section]")).top).toBeCloseTo(0, 0);
});
