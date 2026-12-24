import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage, picture, testEffectPage } from "./page.js";

const { open } = itemPage("typewriter");
testEffectPage("typewriter", open, { scene: "Cycle", continuous: true });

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

/** How far each character of an element is from the right edge of its paragraph. */
const characters = (page: Page, selector: string) =>
  page.locator(selector).evaluate((line) => {
    const right = line.closest("p")?.getBoundingClientRect().right ?? Number.NaN;
    const texts = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    const found: number[] = [];
    while (texts.nextNode()) {
      const { length } = texts.currentNode as Text;
      for (let i = 0; i < length; i++) {
        const range = document.createRange();
        range.setStart(texts.currentNode, i);
        range.setEnd(texts.currentNode, i + 1);
        found.push(right - range.getBoundingClientRect().right);
      }
    }
    return found;
  });

/** Expects an effect's characters where plain text has them, within 2 px. */
async function expectPlainOrder(page: Page, selector: string): Promise<void> {
  const [ours, plain] = [await characters(page, selector), await characters(page, "[data-plain]")];
  expect(ours).toHaveLength(plain.length);
  ours.forEach((place, i) => {
    expect(Math.abs(place - (plain[i] ?? Number.NaN)), `character ${i}`).toBeLessThanOrEqual(2);
  });
}

/** When the page first showed something, and when it showed its largest text, in ms. */
const paints = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ first: number; largest: number }>((resolve) => {
        new PerformanceObserver((list) =>
          resolve({
            first: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0,
            largest: list.getEntries().at(-1)?.startTime ?? Number.NaN,
          }),
        ).observe({ type: "largest-contentful-paint", buffered: true });
      }),
  );

const sentence = "Light that moves, then holds still.";
const phase = (root: Locator) => root.locator("[data-phase]");

/** Waits for a text of a cycle, frame by frame in the page: an assertion looks only every .5 s, and can miss it. */
const reaches = (root: Locator, text: string, phase = "") =>
  root.evaluate(
    async (el, { text, phase }) => {
      const now = () => el.querySelector<HTMLElement>("[data-phase]");
      while (now()?.textContent !== text || (phase && now()?.dataset.phase !== phase)) {
        await new Promise(requestAnimationFrame);
      }
    },
    { text, phase },
  );

/** The letters that can be seen now, joined up. */
const seen = (root: Locator) =>
  root.evaluate((el) =>
    [...el.querySelectorAll("[data-phase] [data-typewriter-letter]")]
      .filter((letter) => !/ 0\.00\d*\)$/.test(getComputedStyle(letter).color))
      .map((letter) => letter.textContent)
      .join(""),
  );

/** How many carets can be seen. */
const carets = (root: Locator) =>
  root.evaluate(
    (el) =>
      [...el.querySelectorAll("[data-phase] [data-typewriter-letter]")].filter(
        (letter) => Number(getComputedStyle(letter, "::after").opacity) > 0,
      ).length,
  );

/** Starts every animation again and stops it at `seconds`. */
const seek = (root: Locator, seconds: number) =>
  root.evaluate((el, at) => {
    (el as HTMLElement).style.display = "none";
    el.getBoundingClientRect();
    (el as HTMLElement).style.display = "";
    for (const animation of el.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = at * 1000;
    }
  }, seconds);

test("types in order, with one caret at any moment", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Headline", { hydrate: "never" });
  // 8 ticks of 1/24 s for the caret alone, 1 for each letter, 5 more after the comma.
  for (const [seconds, text] of [
    [0.2, ""],
    [0.35, "L"],
    [1.03, "Light that moves,"],
    [1.2, "Light that moves,"],
    [1.28, "Light that moves, "],
    [1.97, sentence],
  ] as const) {
    await seek(root, seconds);
    expect(await seen(root), `${seconds} s`).toBe(text);
    expect(await carets(root), `${seconds} s`).toBe(1);
  }
});

for (const [scene, side] of [
  ["Headline", "left"],
  ["Arabic", "right"],
] as const) {
  test(`draws its caret beside the ${side} edge, as tall as the letters: ${scene}`, {
    tag: "@engines",
  }, async ({ page }) => {
    const root = await open(page, scene, { hydrate: "never" });
    // Nothing but the caret is there yet.
    await seek(root, 0.2);
    const { x, top, size } = await root.evaluate((el, side) => {
      const letter = el.querySelectorAll("[data-typewriter-letter]")[1] as HTMLElement;
      const box = letter.getClientRects()[0] as DOMRect;
      return { x: box[side], top: box.top, size: Number.parseFloat(getComputedStyle(el).fontSize) };
    }, side);
    const clip = {
      x: Math.max(0, Math.round(x) - 12),
      y: Math.max(0, Math.round(top - size / 2)),
      width: 24,
      height: Math.round(size * 2),
    };
    const { at, width, height } = await picture(page, clip);
    const rows = new Set<number>();
    const columns = new Set<number>();
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < width; column++) {
        // Coral itself, not its glow.
        const [red = 0, , blue = 0] = at(column, row);
        if (red - blue < 110) continue;
        rows.add(row);
        columns.add(column);
      }
    }
    expect(columns.size).toBeGreaterThanOrEqual(1);
    expect(columns.size).toBeLessThanOrEqual(5);
    expect(rows.size).toBeGreaterThan(size * 0.7);
    expect(rows.size).toBeLessThan(size * 1.3);
  });
}

test("a letter lands in coral, turns cobalt in one step, and cools to ink", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Headline", { hydrate: "never" });
  // As pixels: engines write the same colour in different ways.
  const rgb = (colour: string) =>
    root.evaluate((el, colour) => {
      const probe = document.createElement("i");
      probe.style.color = colour;
      el.append(probe);
      const context = document
        .createElement("canvas")
        .getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("No 2D context");
      context.fillStyle = getComputedStyle(probe).color;
      probe.remove();
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data];
    }, colour);
  const letter = root.locator("[data-typewriter-letter]").nth(1);
  for (const [after, colour] of [
    [0.02, "var(--glowyx-typewriter-front)"],
    [0.07, "var(--glowyx-typewriter-front)"],
    [0.085, "var(--glowyx-typewriter-light)"],
    [0.7, "currentColor"],
  ] as const) {
    await seek(root, 8 / 24 + after);
    const found = await rgb(await letter.evaluate((el) => getComputedStyle(el).color));
    (await rgb(colour)).forEach((channel, i) => {
      expect(Math.abs(channel - (found[i] ?? Number.NaN)), `${after} s`).toBeLessThanOrEqual(8);
    });
  }
});

test("types without script, stays, and is copied once", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Headline", { hydrate: "never" });
  await expect.poll(() => running(root)).toBe(0);
  expect(await seen(root)).toBe(sentence);
  expect(await carets(root)).toBe(0);
  expect(await copied(page.locator("h1"))).toBe(sentence);
});

test("nothing beside it moves while it goes round", { tag: "@engines" }, async ({ page }) => {
  await watch(page, "[data-beside], [data-glowyx-typewriter]");
  const cycle = await open(page, "Cycle", { hydrate: 300 });
  await reaches(cycle, "you");
  await reaches(cycle, "teams");
  expect(await places(page)).toBe(1);
  // One text that wraps: its later lines are in place from the first frame.
  await page.setViewportSize({ width: 320, height: 640 });
  const one = await open(page, "Headline", { hydrate: 300 });
  await expect.poll(() => seen(one)).toBe(sentence);
  expect(await places(page)).toBe(1);
});

test("waits below the fold, then types, with the closing blink last", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Below");
  await expect(root).toHaveAttribute("data-reveal", "armed");
  expect(await seen(root)).toBe("");
  expect(await root.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  await root.scrollIntoViewIfNeeded();
  await expect(root).toHaveAttribute("data-reveal", "playing");
  const blink = await root.evaluate(
    (el) =>
      el
        .getAnimations({ subtree: true })
        .find((a) => (a as CSSAnimation).animationName === "glowyx-typewriter-rest")
        ?.effect?.getComputedTiming().progress,
  );
  expect(blink, "the blink has not begun").toBeNull();
  await root.evaluate(async (el) => {
    while (el.dataset.reveal !== "done") await new Promise(requestAnimationFrame);
  });
  expect(await seen(root)).toBe(sentence);
  // Seen once is enough.
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(200);
  await expect(root).toHaveAttribute("data-reveal", "done");
});

test("paused at any moment leaves the whole text, still and without a caret", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Cycle");
  for (let i = 0; i < 9; i++) {
    await page.waitForTimeout(130 + i * 20);
    await page.getByRole("button", { name: "Pause motion" }).click();
    await expect(root).toHaveAttribute("data-paused", "asked");
    expect(await seen(root), `pause ${i}`).toBe(await phase(root).textContent());
    expect([await running(root), await carets(root)], `pause ${i}`).toEqual([0, 0]);
    await page.getByRole("button", { name: "Resume motion" }).click();
  }
});

test("where nothing moves, a cycle shows its first text and an ending one its last", {
  tag: "@engines",
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Cycle");
  expect(await copied(page.locator("[data-line]"))).toBe("Built for teams today");
  await open(page, "Ends");
  expect(await copied(page.locator("[data-line]"))).toBe("Built for you");
});

test("prints the text a cycle is on, whole", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Cycle");
  await reaches(root, "side projects", "erase");
  await page.emulateMedia({ media: "print" });
  expect(await seen(root)).toBe(await phase(root).textContent());
});

test("goes on when the page wakes up after the first text", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Cycle", { hydrate: 1200 });
  await expect(phase(root)).toHaveText("side projects");
  // Below the fold nobody has seen the first text yet, so it is typed when it is seen.
  const below = await open(page, "CycleBelow", { hydrate: 1200 });
  await expect(below).toHaveAttribute("data-reveal", "armed");
  await expect(phase(below)).toHaveText("teams");
  await below.scrollIntoViewIfNeeded();
  await expect(below).toHaveAttribute("data-reveal", "playing");
  await expect(phase(below)).toHaveText("side projects");
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`types its last text where it will stand, ${dir}`, { tag: "@engines" }, async ({ page }) => {
    const root = await open(page, "Ends", { dir });
    await reaches(root, "you", "whole");
    const box = (piece: string) =>
      root.locator(piece).evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const { left, right, top } = range.getBoundingClientRect();
        return [left, right, top];
      });
    const typed = await box("[data-phase] > span");
    await page.emulateMedia({ reducedMotion: "reduce" });
    const final = await box("[data-typewriter-final] > span");
    typed.forEach((side, i) => {
      expect(Math.abs(side - (final[i] ?? Number.NaN))).toBeLessThan(1);
    });
  });
}

test("leaves the quotation marks after it as they are", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Quotes");
  const [before, after] = await page
    .locator("q")
    .evaluateAll((all) => all.map((q) => q.getBoundingClientRect().width));
  expect(after).toBe(before);
});

test("breaks its lines where plain text does, between letters too", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Lines");
  /** Every text as its lines, without the spaces at their ends. */
  const lines = (selector: string) =>
    page.locator(selector).evaluateAll((all) =>
      all.map((el) => {
        const found = [""];
        const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let bottom: number | undefined;
        while (texts.nextNode()) {
          const node = texts.currentNode as Text;
          for (let i = 0; i < node.length; i++) {
            const range = document.createRange();
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            const box = range.getBoundingClientRect();
            if (box.width) {
              if (bottom !== undefined && box.top >= bottom - 5) found.push("");
              bottom = box.bottom;
            }
            found.push(`${found.pop()}${node.data[i]}`);
          }
        }
        return found.map((line) => line.trim());
      }),
    );
  const plain = await lines("[data-plain]");
  expect(plain.map((text) => text.length > 1)).toEqual([true, true, true, true]);
  expect((await lines("p [data-phase]")).slice(0, 4)).toEqual(plain);
  // Chromium sets brackets that meet closer together, and only in a text that isn't cut.
  expect(await lines("[data-one-line] [data-phase]")).toEqual([["「光」、「影」。（あ）、い"]]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("a cycle follows the sentence, in centred and indented text too", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Centred");
  const gap = await root.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el.querySelector("[data-phase]") as HTMLElement);
    return range.getBoundingClientRect().left - el.getBoundingClientRect().left;
  });
  expect(Math.abs(gap)).toBeLessThan(1);
});

test("Arabic words stay joined and in order, with a number between them", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Arabic", { hydrate: "never" });
  await expectPlainOrder(page, "[data-phase]");
});

test("counts as painted from the start, though its letters still wait", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "WebKit doesn't count text this faint");
  const root = await open(page, "Headline", { hydrate: "never" });
  await expect.poll(() => running(root)).toBe(0);
  const { first, largest } = await paints(page);
  expect(largest).toBeLessThanOrEqual(first + 50);
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "WebKit has no forced colours");

  test("shows whole text and no caret", { tag: "@engines" }, async ({ page }) => {
    const one = await open(page, "Headline");
    expect([await seen(one), await carets(one), await running(one)]).toEqual([sentence, 0, 0]);
    const several = await open(page, "Cycle");
    expect([await seen(several), await carets(several), await running(several)]).toEqual([
      "teams",
      0,
      0,
    ]);
  });
});
