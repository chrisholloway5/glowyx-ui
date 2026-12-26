import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

const { open } = itemPage("animated-list");
testEffectPage("animated-list", open, { scene: "Feed" });

/** What a list's first item looks like at `ms` of its own clock, which includes its delay. */
const at = (root: Locator, ms: number) =>
  root
    .locator("li")
    .first()
    .evaluate((el, time) => {
      const [animation] = el.getAnimations();
      if (!animation) throw new Error("It isn't animated");
      animation.pause();
      animation.currentTime = time;
      const { filter, opacity, transform } = getComputedStyle(el);
      return { filter, opacity: Number(opacity), transform };
    }, ms);

const opacities = (root: Locator) =>
  root.locator("li").evaluateAll((all) => all.map((el) => Number(getComputedStyle(el).opacity)));

/** Presses `button`, and gives where `item` is before it and in each of the next frames. */
const follow = (item: Locator, button: string, frames = 40) =>
  item.evaluate(
    async (el, { button, frames }) => {
      const control = [...document.querySelectorAll("button")].find(
        (b) => b.textContent === button,
      );
      const before = el.getBoundingClientRect().top;
      control?.click();
      const tops: number[] = [];
      for (let i = 0; i < frames; i++) {
        await new Promise(requestAnimationFrame);
        tops.push(el.getBoundingClientRect().top);
      }
      return { before, tops };
    },
    { button, frames },
  );

/**
 * Every animation of the page has ended, and a frame has shown it. In WebKit they end by the clock:
 * until the next frame everything stands where the last one drew it, and no animationend has come.
 */
const atRest = async (page: Page) => {
  await expect
    .poll(() =>
      page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length),
    )
    .toBe(0);
  await page.evaluate(() => new Promise(requestAnimationFrame));
};

const topOf = (item: Locator) => item.evaluate((el) => el.getBoundingClientRect().top);

/**
 * Clicks `button`, which adds an item or takes one away, waits until React has drawn that, and stops
 * every animation there: on a busy machine one could end before the test's next look. Gives how each
 * item starts to slide.
 */
const press = (page: Page, button = "Add") =>
  page.evaluate(async (button) => {
    const items = () => [...document.querySelectorAll("li")];
    const { length } = items();
    [...document.querySelectorAll("button")].find((b) => b.textContent === button)?.click();
    while (items().length === length) await new Promise((resolve) => setTimeout(resolve));
    return items().map((el) => {
      const all = el.getAnimations();
      for (const animation of all) animation.pause();
      const frames = all.flatMap((a) => (a.effect as KeyframeEffect).getKeyframes()[0] ?? []);
      return frames.flatMap(({ translate }) => (translate ? [String(translate)] : []));
    });
  }, button);

/** Where `item` sets out, once `press` has stopped it. */
const startOf = (item: Locator) =>
  item.evaluate((el) => {
    for (const animation of el.getAnimations()) animation.currentTime = 0;
    return el.getBoundingClientRect().top;
  });

/** Lets what `press` has stopped go on to its end. */
const goOn = async (page: Page) => {
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) animation.play();
  });
  await atRest(page);
};

test("an item rises over its light, and keeps nothing of it", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Slow");
  const light = /^drop-shadow\(.* 0\.45\) 0px 4px 16px\)$/;
  const start = await at(root, 0);
  expect(start.opacity).toBeCloseTo(0.003, 3);
  expect(start.transform).toBe("matrix(1, 0, 0, 1, 0, 12)");
  expect(start.filter).toMatch(light);
  const lit = await at(root, 10_280);
  expect(lit.opacity).toBe(1);
  expect(lit.filter).toMatch(light);
  expect(await at(root, 10_700)).toEqual({ filter: "none", opacity: 1, transform: "none" });
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });

  test("has no light, and still arrives", { tag: "@engines" }, async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "WebKit has no forced colours");
    const root = await open(page, "Slow");
    const start = await at(root, 0);
    expect(start.opacity).toBeCloseTo(0.003, 3);
    expect(start.filter).toMatch(/^drop-shadow\((rgba\(.*, 0\)|.* \/ 0\)) 0px 4px 16px\)$/);
  });
});

test("three hundred items have settled within 1.35 seconds", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Hundreds", { hydrate: "never" });
  const ends = await root.evaluate((el) =>
    el
      .getAnimations({ subtree: true })
      .map((animation) => Number(animation.effect?.getComputedTiming().endTime)),
  );
  expect(ends).toHaveLength(300);
  // The scene waits ten seconds first.
  expect(Math.max(...ends)).toBeLessThanOrEqual(11_350);
});

test("shows every item without script, and at once under reduced motion", {
  tag: "@engines",
}, async ({ page }) => {
  const feed = await open(page, "Feed", { hydrate: "never" });
  await page.waitForTimeout(2000);
  expect(await opacities(feed)).toEqual([1, 1, 1, 1]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await opacities(await open(page, "Slow", { hydrate: "never" }))).toEqual([1, 1]);
});

test("the others move over for an item put on top", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Feed");
  // What moves at first may not have begun yet.
  await page.waitForTimeout(300);
  await atRest(page);
  const old = root.locator("li", { hasText: "Row 1" });
  const before = await topOf(old);
  await press(page);
  expect(await startOf(old)).toBeCloseTo(before, 0);
  await goOn(page);
  expect(await topOf(old)).toBeCloseTo(before + 72, 0);
});

test("a second item on top of a moving list makes nothing jump", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Feed");
  await atRest(page);
  const old = root.locator("li", { hasText: "Row 1" });
  /** Holds the animation at `index` at `ms`, and gives where the item is then. */
  const hold = (index: number, ms: number) =>
    old.evaluate(
      (el, { index, ms }) => {
        const animation = el.getAnimations()[index];
        if (!animation) throw new Error(`No animation ${index}`);
        animation.pause();
        animation.currentTime = ms;
        return el.getBoundingClientRect().top;
      },
      { index, ms },
    );
  await press(page);
  const before = await hold(0, 100);
  await press(page);
  expect(await hold(1, 0)).toBeCloseTo(before, 0);
});

test("something above the list that grows doesn't count as a move", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Feed");
  await atRest(page);
  await root.evaluate((el) => {
    const banner = document.createElement("div");
    banner.style.height = "100px";
    el.before(banner);
  });
  // One row and a gap.
  const slide = ["0px -72px"];
  expect(await press(page)).toEqual([[], slide, slide, slide, slide]);
});

test("under reduced motion an item is simply there, and nothing slides", {
  tag: "@engines",
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const root = await open(page, "Feed");
  const { before, tops } = await follow(root.locator("li", { hasText: "Row 1" }), "Add", 4);
  // React may draw the new list a frame after the click.
  expect(tops.slice(1)).toEqual([before + 72, before + 72, before + 72]);
  expect(await opacities(root)).toEqual([1, 1, 1, 1, 1]);
});

test("is held below the fold, prints whole, plays when it is seen, and stays", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Below");
  const all = (opacity: number) => Array.from({ length: 9 }, () => opacity);
  await expect(root).toHaveAttribute("data-reveal", "armed");
  expect(await opacities(root)).toEqual(all(0));
  await page.emulateMedia({ media: "print" });
  expect(await opacities(root)).toEqual(all(1));
  await page.emulateMedia({ media: "screen" });
  await root.scrollIntoViewIfNeeded();
  await expect(root).toHaveAttribute("data-reveal", "playing");
  await atRest(page);
  // Shown again, as in a tab panel: an animation that isn't over would start anew.
  const shown = await root.evaluate((el) => {
    el.style.display = "none";
    el.getBoundingClientRect();
    el.style.display = "";
    return [...el.querySelectorAll("li")].map((item) => Number(getComputedStyle(item).opacity));
  });
  expect(shown).toEqual(all(1));
});

test("a Tab into the eighth item of a held list shows it at once", { tag: "@engines" }, async ({
  page,
  browserName,
}) => {
  const root = await open(page, "Below");
  await expect(root).toHaveAttribute("data-reveal", "armed");
  await page.getByRole("button", { name: "Before" }).focus();
  await page.evaluate(() => {
    document.addEventListener("focusin", (event) => {
      const item = (event.target as Element).closest("li");
      requestAnimationFrame(() => {
        if (item) document.body.dataset.opacity = getComputedStyle(item).opacity;
      });
    });
  });
  // Safari's Tab leaves buttons out unless Option is held.
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(page.getByRole("button", { name: "Open" })).toBeFocused();
  await expect(page.locator("body")).toHaveAttribute("data-opacity", "1");
});

// Each time the list begins 150 px above the top of what scrolls.
for (const [scene, scroller, top] of [
  ["LongInPage", "html", 450],
  ["LongInItself", "[data-testid=rows]", 150],
  ["LongInPanel", "[data-testid=panel]", 250],
] as const) {
  test(`${scene}: a row that people read stays put when one is added above`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, scene);
    await page.locator(scroller).evaluate((el, y) => el.scrollTo(0, y), top);
    await atRest(page);
    const { before, tops } = await follow(page.getByTestId("row-6"), "Add");
    await expect(page.getByTestId("row-0")).toHaveCount(1);
    expect(before).toBeGreaterThan(0);
    expect(tops.filter((top) => Math.abs(top - before) > 1)).toEqual([]);
  });

  test(`${scene}: the rows below stay put when the top one in view goes`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, scene);
    await page.locator(scroller).evaluate((el, y) => el.scrollTo(0, y), top);
    await atRest(page);
    const { before, tops } = await follow(page.getByTestId("row-6"), "Dismiss 3");
    await expect(page.getByTestId("row-3")).toHaveCount(0);
    expect(before).toBeGreaterThan(0);
    expect(tops.filter((top) => Math.abs(top - before) > 1)).toEqual([]);
  });

  test(`${scene}: the rows below close the gap when one further down goes`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, scene);
    await page.locator(scroller).evaluate((el, y) => el.scrollTo(0, y), top);
    await atRest(page);
    const above = page.getByTestId("row-4");
    const below = page.getByTestId("row-6");
    const start = await topOf(above);
    const before = await topOf(below);
    await press(page, "Dismiss 5");
    expect(await startOf(below)).toBeCloseTo(before, 0);
    expect(await topOf(above)).toBeCloseTo(start, 0);
    await goOn(page);
    expect(await topOf(below)).toBeCloseTo(before - 60, 0);
  });
}

/**
 * Lets the page be drawn with every item held on its way. Then the items go on by a thousandth of a
 * second, as they do between two frames, and `button` is pressed at once. Gives by how much `item` has
 * moved.
 */
const pressOnTheWay = (item: Locator, button: string) =>
  item.evaluate(async (el, button) => {
    const list = el.parentElement as HTMLElement;
    // Without the way that is left to it.
    const place = () => list.getBoundingClientRect().top + (el as HTMLElement).offsetTop;
    const all = document.getAnimations();
    for (const animation of all) animation.pause();
    await Promise.all(all.map((animation) => animation.ready));
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    const before = place();
    const { length } = list.children;
    for (const animation of all) animation.currentTime = Number(animation.currentTime) + 1;
    [...document.querySelectorAll("button")].find((b) => b.textContent === button)?.click();
    while (list.children.length === length) await new Promise((resolve) => setTimeout(resolve));
    return { moving: all.length, moved: place() - before };
  }, button);

for (const [button, what] of [
  ["Add", "one is added above"],
  ["Dismiss 3", "the top one in view goes"],
] as const) {
  test(`rows that are still arriving stay put when ${what}`, { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, "LongArriving");
    await page.evaluate(() => scrollTo(0, 450));
    const { moving, moved } = await pressOnTheWay(page.getByTestId("row-6"), button);
    expect(moving).toBe(40);
    expect(Math.abs(moved)).toBeLessThan(1);
  });
}

test("rows that are making room stay put when one is added above", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "LongInPage");
  await atRest(page);
  await press(page);
  // Firefox keeps a row where the eye has it, with the way it has gone since its last layout. On a busy
  // machine that is many pixels by now, so they go back to where they set out.
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) animation.currentTime = 0;
    scrollTo(0, 450);
  });
  const { moving, moved } = await pressOnTheWay(page.getByTestId("row-6"), "Add");
  expect(moving).toBeGreaterThan(1);
  expect(Math.abs(moved)).toBeLessThan(1);
});

test("a list that is shown with a new item in it has nothing to slide from", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Hidden");
  await atRest(page);
  await page.getByRole("button", { name: "Hide" }).click();
  await expect(page.locator("li").first()).toBeHidden();
  // Long enough for whatever watches the sizes of the items to have run.
  await page.waitForTimeout(200);
  expect(await press(page, "Show with news")).toEqual([[], [], [], []]);
});

test("a list that gets a new item just after it is shown slides by one row", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Hidden");
  await atRest(page);
  await page.getByRole("button", { name: "Hide" }).click();
  await expect(page.locator("li").first()).toBeHidden();
  await page.waitForTimeout(200);
  const slide = ["0px -60px"];
  expect(await press(page, "Show, then get news")).toEqual([[], slide, slide, slide]);
});

test("an item that grew is where the next one starts from", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Fixed");
  await atRest(page);
  await page.getByRole("button", { name: "More" }).click();
  await page.waitForTimeout(200);
  const second = page.getByTestId("second");
  const before = await topOf(second);
  await press(page);
  expect(await startOf(second)).toBeCloseTo(before, 0);
  await goOn(page);
  expect(await topOf(second)).toBeGreaterThan(before);
});
