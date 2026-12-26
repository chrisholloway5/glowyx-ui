import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

const { open } = itemPage("rotating-text");
// A change that has begun is finished, and its colour cools, before it is still.
testEffectPage("rotating-text", open, { scene: "Headline", continuous: true, settle: 1200 });

const running = (root: Locator) =>
  root.evaluate(
    (el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length,
  );

/** What somebody gets who selects a line and copies it. */
const copied = (line: Locator) =>
  line.evaluate((el) => {
    getSelection()?.selectAllChildren(el);
    return String(getSelection()).replace(/\s+/g, " ").trim();
  });

/** Notes where these elements are in every frame, from the first one on. Call it before `open`. */
const watch = (page: Page, selector: string) =>
  page.addInitScript((selector) => {
    const places = new Set<string>();
    Object.assign(window, { places });
    const look = () => {
      if (document.readyState !== "loading") {
        const boxes = [...document.querySelectorAll(selector)].map((el) => {
          const { x, y, width, height } = el.getBoundingClientRect();
          return [x, y, width, height];
        });
        places.add(JSON.stringify(boxes));
      }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, selector);

/** In how many different places they have been. */
const places = (page: Page) =>
  page.evaluate(() => (window as unknown as { places: Set<string> }).places.size);

/** The word that comes, or that stands. */
const word = (root: Locator) => root.locator("[data-rotating-text-ink]").last();

test("nothing beside it moves for a whole round", { tag: "@engines" }, async ({ page }) => {
  await watch(page, "[data-beside], [data-glowyx-rotating-text]");
  const root = await open(page, "Headline", { hydrate: 300 });
  // In the page, because each word stands for less than a second.
  await root.evaluate(async (el) => {
    for (const text of ["yours", "brilliant"]) {
      while ([...el.querySelectorAll("[data-rotating-text-ink]")].at(-1)?.textContent !== text) {
        await new Promise(requestAnimationFrame);
      }
    }
  });
  expect(await places(page)).toBe(1);
});

test("the letters stand still while the light crosses them", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Headline");
  const changes = await root.evaluate(async (el) => {
    const frame = () => new Promise(requestAnimationFrame);
    /** What slides a window over the letters, or slides the letters back. */
    const wipes = () =>
      (el.getAnimations({ subtree: true }) as CSSAnimation[]).filter(({ animationName }) =>
        /-(open|close)(-hold)?$/.test(animationName),
      );
    const seen = [];
    for (let change = 0; change < 2; change++) {
      while (wipes().length < 4) await frame();
      const moving = wipes();
      await Promise.all(moving.map((one) => one.ready));
      const starts = moving.map((one) => Number(one.startTime));
      const now = moving[0]?.currentTime ?? 0;
      // Held at one moment after the other. While they run, WebKit works out each of them anew when it
      // is asked for a place, at the time of asking, and between two of them a busy machine takes a while.
      for (const one of moving) one.pause();
      const places = new Map<Element, DOMRect>();
      let furthest = 0;
      for (let at = 0; at < 560; at += 10) {
        for (const one of moving) one.currentTime = at;
        for (const ink of el.querySelectorAll("[data-rotating-text-ink]")) {
          const box = ink.getBoundingClientRect();
          const first = places.get(ink) ?? box;
          places.set(ink, first);
          furthest = Math.max(furthest, Math.abs(box.x - first.x), Math.abs(box.y - first.y));
        }
      }
      for (const one of moving) one.currentTime = now;
      for (const one of moving) one.play();
      seen.push({ words: places.size, furthest, apart: Math.max(...starts) - Math.min(...starts) });
      while (wipes().some((one) => moving.includes(one))) await frame();
    }
    return seen;
  });
  expect(changes).toHaveLength(2);
  for (const { words, furthest, apart } of changes) {
    expect(words).toBe(2);
    expect(furthest).toBeLessThan(0.5);
    // They run together, or the letters would shake all the same.
    expect(apart).toBe(0);
  }
});

test("paused at any moment, it ends on a whole word and stands still", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Headline");
  for (let i = 0; i < 7; i++) {
    await page.waitForTimeout(100 + i * 70);
    await page.getByRole("button", { name: "Pause motion" }).click();
    // Asked, not timed: on a busy machine a change can take longer to begin than it lasts.
    await expect(root).toHaveAttribute("data-paused", "asked");
    // Asked at once: when a turn ends as the button is pressed, one more change begins a moment later.
    const shown = () =>
      root.evaluate((el) => {
        const left = (piece: Element | null) => piece?.getBoundingClientRect().x ?? Number.NaN;
        const pair = el.querySelector("[data-rotating-text-pair]") as Element;
        const now = [...pair.querySelectorAll("[data-rotating-text-hold]")].at(-1)?.parentElement;
        const old = pair.querySelector("[data-state=out]");
        return {
          running: el.getAnimations({ subtree: true }).filter((a) => a.playState === "running")
            .length,
          whole: Math.abs(left(now ?? null) - left(pair)) < 1,
          oldIsGone: !old || left(old) >= pair.getBoundingClientRect().right - 1,
        };
      });
    await expect.poll(shown, `pause ${i}`).toEqual({ running: 0, whole: true, oldIsGone: true });
    await page.getByRole("button", { name: "Resume motion" }).click();
  }
});

test("scrolled away in mid-change, it holds there and goes on from there", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Headline");
  await page.evaluate(() => {
    document.body.style.paddingBottom = "300vh";
  });
  const wipe = () =>
    root.evaluate((el) =>
      Number(
        el
          .getAnimations({ subtree: true })
          .find((a) => (a as CSSAnimation).animationName === "glowyx-rotating-text-open")
          ?.currentTime,
      ),
    );
  // In the page, because a wipe takes only .56 s. Then slower, so that the page has time to notice.
  await root.evaluate(async (el) => {
    for (;;) {
      const wipe = el
        .getAnimations({ subtree: true })
        .find((a) => (a as CSSAnimation).animationName === "glowyx-rotating-text-open");
      const at = Number(wipe?.currentTime);
      if (at > 100 && at < 300) break;
      await new Promise(requestAnimationFrame);
    }
    for (const animation of el.getAnimations({ subtree: true })) animation.playbackRate = 0.2;
    scrollTo(0, document.body.scrollHeight);
  });
  await expect(root).toHaveAttribute("data-paused", "");
  await page.waitForTimeout(50);
  expect(await running(root)).toBe(0);
  const held = await wipe();
  expect(held).toBeGreaterThan(100);
  expect(held).toBeLessThan(560);
  await page.waitForTimeout(200);
  expect(await wipe()).toBe(held);
  const old = await word(root).textContent();
  await page.evaluate(() => scrollTo(0, 0));
  await expect(word(root)).not.toHaveText(old ?? "");
});

test("where nothing moves, a cycle shows its first word and an ending one its last", {
  tag: "@engines",
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Headline");
  expect(await copied(page.locator("[data-line]"))).toBe("Build something brilliant today");
  await open(page, "Ends");
  expect(await copied(page.locator("[data-line]"))).toBe("Build something yours");
});

test("the first word stands without script", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Headline", { hydrate: "never" });
  await page.waitForTimeout(1000);
  expect(await copied(page.locator("[data-line]"))).toBe("Build something brilliant today");
});

test("prints the word it is on", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Headline");
  await expect(root.locator("[data-state=in]")).toHaveText("fast");
  await page.emulateMedia({ media: "print" });
  const printed = await root.evaluate((el) =>
    [...el.querySelectorAll("[data-rotating-text-ink]")]
      .filter((ink) => getComputedStyle(ink).visibility === "visible")
      .map((ink) => ink.textContent),
  );
  expect(printed).toEqual([await word(root).textContent()]);
});

test("the last word stays, also after its panel was hidden", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Ends");
  await expect(root.locator("[data-ended]")).toHaveText("yours");
  expect(await copied(page.locator("[data-line]"))).toBe("Build something yours");
  await root.evaluate((el) => {
    (el as HTMLElement).style.display = "none";
    el.getBoundingClientRect();
    (el as HTMLElement).style.display = "";
  });
  expect(await running(root)).toBe(0);
});

test("without a rest, no change is cut short", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "NoRest");
  const five = await root.evaluate(async (el) => {
    const next = async () => {
      const pair = el.querySelector("[data-rotating-text-pair]");
      while (el.querySelector("[data-rotating-text-pair]") === pair) {
        await new Promise(requestAnimationFrame);
      }
    };
    await next();
    const start = performance.now();
    for (let i = 0; i < 5; i++) await next();
    return performance.now() - start;
  });
  // Together, because a slow frame makes one change look shorter. They take 2,800 ms.
  expect(five).toBeGreaterThan(2300);
});

test("the light crosses in reading order, on the edge between the two words", {
  tag: "@engines",
}, async ({ page }) => {
  for (const [dir, way] of [
    ["ltr", 1],
    ["rtl", -1],
  ] as const) {
    const root = await open(page, "Headline", { dir });
    // Held at two moments: on a busy machine, a wait can last until the wipe is over.
    const [early, late] = await root.evaluate(async (el, dir) => {
      const beam = () => el.querySelector<HTMLElement>("[data-rotating-text-beam]");
      // One whose light is over is no good: a slow frame can skip a whole wipe.
      while (!beam()?.getAnimations().length) await new Promise(requestAnimationFrame);
      const left = (selector: string) =>
        el.querySelector(selector)?.getBoundingClientRect().left ?? Number.NaN;
      const all = el.getAnimations({ subtree: true });
      for (const animation of all) animation.pause();
      return [150, 350].map((at) => {
        for (const animation of all) animation.currentTime = at;
        return {
          beam:
            left("[data-rotating-text-beam]") + (dir === "ltr" ? 0 : (beam()?.offsetWidth ?? 0)),
          edge: left(`[data-state=${dir === "ltr" ? "out" : "in"}]`),
        };
      });
    }, dir);
    expect(((late?.beam ?? 0) - (early?.beam ?? 0)) * way, dir).toBeGreaterThan(40);
    // The window has .1em more at each side than the light, and an em is 32 px here.
    for (const at of [early, late]) {
      expect(Math.abs((at?.beam ?? Number.NaN) - (at?.edge ?? 0)), dir).toBeLessThan(4);
    }
  }
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "WebKit has no forced colours");

  test("the words still change, without the light", { tag: "@engines" }, async ({ page }) => {
    const root = await open(page, "Headline");
    await expect(root.locator("[data-state=in]")).toHaveText("fast");
    await expect(root.locator("[data-rotating-text-beam]")).toBeHidden();
  });
});

test("the word follows the sentence, in centred and indented text too", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Centred");
  const gap = (line: string, word: string) =>
    page.locator(line).evaluate((el, word) => {
      const range = document.createRange();
      range.selectNodeContents(el.firstChild as Node);
      const found = el.querySelector(word) as Element;
      return found.getBoundingClientRect().x - range.getBoundingClientRect().right;
    }, word);
  const plain = await gap("[data-plain]", "span");
  const ours = await gap("p:not([data-plain])", "[data-rotating-text-ink]");
  expect(Math.abs(ours - plain)).toBeLessThanOrEqual(1);
});

test("the widest phrase stays on one line at any size", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Phrases");
  const { lines, broken } = await page.evaluate(() => {
    const inks = [...document.querySelectorAll<HTMLElement>("[data-rotating-text-ink]")];
    const range = document.createRange();
    const broken = inks.filter((ink) => {
      range.selectNodeContents(ink);
      const tops = [...range.getClientRects()].map((box) => Math.round(box.top));
      return new Set(tops).size !== 1;
    });
    return {
      lines: inks.length,
      broken: broken.map((ink) => `${ink.textContent} at ${getComputedStyle(ink).fontSize}`),
    };
  });
  expect(lines).toBe(300);
  expect(broken).toEqual([]);
});

/** Holds a change at so many ms, and gives what is painted of each word. Call it during a change. */
const heldAt = (root: Locator, at: number) =>
  root.evaluate((el, at) => {
    for (const animation of el.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = at;
    }
    return [...el.querySelectorAll("[data-state] [data-rotating-text-ink]")].map(
      (ink) => getComputedStyle(ink).visibility,
    );
  }, at);

test("in a hidden slide, no word shows while it changes", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Slides");
  await expect(root.locator("[data-state=out]")).toBeAttached();
  expect(await heldAt(root, 200)).toEqual(["hidden", "hidden"]);
});

test("the old word is gone when the light has crossed", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Headline");
  await expect(root.locator("[data-state=in]")).toHaveText("fast");
  expect(await heldAt(root, 300)).toEqual(["visible", "visible"]);
  // Not only out of its window: a slanted letter left a sliver on the edge.
  expect(await heldAt(root, 600)).toEqual(["hidden", "visible"]);
});

test("without a rest, a word has cooled when its turn ends", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "NoRest");
  await expect(root.locator("[data-state=in]")).toBeAttached();
  const { lit, turn, colours } = await root.evaluate(async (el) => {
    const find = (name: string) =>
      el
        .getAnimations({ subtree: true })
        .find((a) => (a as CSSAnimation).animationName === `glowyx-rotating-text-${name}`);
    // Not in the frame between two turns, which has neither.
    while (!find("ink") || !find("clock")) await new Promise(requestAnimationFrame);
    const [ink, clock] = [find("ink"), find("clock")];
    ink?.pause();
    clock?.pause();
    const word = el.querySelector("[data-state=in] [data-rotating-text-ink]") as Element;
    const colours = [0, 560].map((at) => {
      if (ink) ink.currentTime = at;
      return getComputedStyle(word).color;
    });
    return {
      lit: ink?.effect?.getComputedTiming().endTime,
      turn: clock?.effect?.getComputedTiming().endTime,
      colours: [...colours, getComputedStyle(el).color],
    };
  });
  expect(turn).toBeCloseTo(560);
  expect(lit).toBeCloseTo(560);
  expect(colours[0]).not.toBe(colours[2]);
  expect(colours[1]).toBe(colours[2]);
});
