import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage, picture, testEffectPage } from "./page.js";

const { open } = itemPage("scramble-text");
testEffectPage("scramble-text", open, { scene: "Headline" });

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

/** When the page showed its largest text, in ms after its first frame. Call `noteFirstFrame` before `open`. */
const largestPaint = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const { firstFrame } = window as unknown as { firstFrame: number };
        new PerformanceObserver((list) =>
          resolve((list.getEntries().at(-1)?.startTime ?? Number.NaN) - firstFrame),
        ).observe({ type: "largest-contentful-paint", buffered: true });
      }),
  );

const noteFirstFrame = (page: Page) =>
  page.addInitScript(() => {
    const look = (now: number) => {
      if (document.querySelector("[data-glowyx-scramble-text]")) {
        Object.assign(window, { firstFrame: now });
      } else requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });

const text = "Clear signal, out of the static";

/** Starts every animation of the effect again and stops it, for `setTime`. One that has ended is on no list. */
const rewind = (root: Locator) =>
  root.evaluate((el) => {
    (el as HTMLElement).style.display = "none";
    el.getBoundingClientRect();
    (el as HTMLElement).style.display = "";
    const animations = el.getAnimations({ subtree: true });
    for (const animation of animations) animation.pause();
    Object.assign(window, {
      setTime: (at: number) => {
        for (const animation of animations) animation.currentTime = at;
      },
    });
  });

/**
 * What each place shows now: "still", "mark 0" to "mark 2", "letter", or nothing. With `times`,
 * everything it shows at these moments of the effect's own clock, in order and once each. Call `rewind` first.
 */
const shown = (root: Locator, times?: number[]) =>
  root.evaluate((el, times) => {
    const seen = (style: CSSStyleDeclaration) =>
      style.visibility === "visible" && Number(style.opacity) > 0;
    const alpha = (colour: string) =>
      Number(/(?:\/ |^rgba\(.*, )([\d.e-]+)\)$/.exec(colour)?.[1] ?? 1);
    const look = (cell: Element) => {
      const noise = cell.querySelector("[data-scramble-text-noise]") as Element;
      const strip = getComputedStyle(noise, "::before");
      const row = (-new DOMMatrix(strip.transform).m42 * 3) / Number.parseFloat(strip.height);
      const now = [
        seen(getComputedStyle(cell, "::after")) && "still",
        seen(getComputedStyle(noise)) && `mark ${Math.round(row)}`,
        alpha(getComputedStyle(cell).color) > 0.01 && "letter",
      ].filter((state) => typeof state === "string");
      return now.length > 0 ? now : ["nothing"];
    };
    const { setTime } = window as unknown as { setTime: (at: number) => void };
    const cells = [...el.querySelectorAll("[data-scramble-text-cell]")];
    const states = cells.map(() => new Set<string>());
    for (const at of times ?? [undefined]) {
      if (at !== undefined) setTime(at);
      cells.forEach((cell, i) => {
        for (const state of look(cell)) states[i]?.add(state);
      });
    }
    return states.map((each) => [...each]);
  }, times);

/** Expects the same in every place. */
async function expectShown(root: Locator, states: string[], times?: number[]): Promise<void> {
  const places = await shown(root, times);
  expect(places.length).toBeGreaterThan(0);
  for (const place of places) expect(place).toEqual(states);
}

test("a place is never empty, and goes through five states and no more", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Headline", { hydrate: "never" });
  await rewind(root);
  const times = Array.from({ length: 384 }, (_, i) => (i * 1000) / 240);
  await expectShown(root, ["still", "mark 0", "mark 1", "mark 2", "letter"], times);
});

test("ends whole without script, and is copied once, without marks", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Headline", { hydrate: "never" });
  await expect.poll(() => running(root)).toBe(0);
  await expectShown(root, ["letter"]);
  expect(await copied(page.locator("h1"))).toBe(`${text} now`);
});

test("nothing beside it moves, from the first frame to the last", { tag: "@engines" }, async ({
  page,
}) => {
  await watch(page, "[data-beside], [data-glowyx-scramble-text]");
  const root = await open(page, "Headline", { hydrate: 300 });
  await expect(root).toHaveAttribute("data-reveal", "done");
  expect(await places(page)).toBe(1);
});

test("is done at once when the script comes after it has ended", { tag: "@engines" }, async ({
  page,
}) => {
  // Otherwise it would play again whenever a tab panel that holds it is shown.
  const root = await open(page, "Headline", { hydrate: 2500 });
  await expect(root).toHaveAttribute("data-reveal", "done");
});

test("a new status comes out of the static as well", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Status");
  await expect(root).toHaveAttribute("data-reveal", "done");
  await page.getByRole("button", { name: "Deploy" }).click();
  expect(await running(root)).toBeGreaterThan(0);
  await expect(page.getByRole("status")).toContainText("Deployed");
  await expect(root).toHaveAttribute("data-reveal", "done");
  await expectShown(root, ["letter"]);
});

test("waits below the fold as still marks, and plays when it is seen", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Below");
  await expect(root).toHaveAttribute("data-reveal", "armed");
  expect(await running(root)).toBe(0);
  await expectShown(root, ["still"]);
  // The second one is a single run, which has its marks in its background.
  const run = page.locator("[data-scramble-text-run]");
  expect(await run.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain("gradient");
  await root.scrollIntoViewIfNeeded();
  await expect(root).toHaveAttribute("data-reveal", "playing");
  await expect(root).toHaveAttribute("data-reveal", "done");
});

test("the text is simply there under reduced motion and in print", { tag: "@engines" }, async ({
  page,
}) => {
  for (const media of [
    { reducedMotion: "reduce" },
    { reducedMotion: null, media: "print" },
  ] as const) {
    await page.emulateMedia(media);
    const root = await open(page, "Headline");
    expect(await running(root)).toBe(0);
    await expectShown(root, ["letter"]);
  }
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "WebKit has no forced colours");

  test("the text is simply there", { tag: "@engines" }, async ({ page }) => {
    const root = await open(page, "Headline");
    expect(await running(root)).toBe(0);
    await expectShown(root, ["letter"]);
  });
});

test("Arabic words stay joined and in order, with a number between them", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Arabic", { hydrate: "never" });
  await expectPlainOrder(page, "[data-glowyx-scramble-text] [aria-hidden]");
});

test("every word has its marks over itself, whichever way it runs", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "BothWays", { hydrate: "never" });
  const found = await page.locator("[aria-hidden] > span").evaluateAll((words) =>
    words.map((word) => {
      const letters = document.createRange();
      letters.selectNodeContents(word.firstChild as Node);
      // A run has no strip: its marks are its own background.
      const marks = word.querySelector("[data-scramble-text-noise]") ?? word;
      const [a, b] = [letters.getBoundingClientRect(), marks.getBoundingClientRect()];
      return { word: word.textContent, off: [b.left - a.left, b.right - a.right] };
    }),
  );
  expect(found).toHaveLength(15);
  for (const { word, off } of found) {
    for (const by of off) expect(Math.abs(by), word ?? "").toBeLessThanOrEqual(2);
  }
});

test("large type at a phone's margin makes no sideways scroll", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Edge");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

/** Where each character of the page's pairs stands from the top of its paragraph: ours, then plain text. */
const lines = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("[data-plain]")].map((plain) =>
      [plain.parentElement?.querySelector("[aria-hidden]"), plain].map((el) => {
        if (!el) return "";
        const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let top = Number.NaN;
        let text = "";
        while (texts.nextNode()) {
          const node = texts.currentNode as Text;
          for (let i = 0; i < node.length; i++) {
            const range = document.createRange();
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            const box = range.getBoundingClientRect();
            // A space at the end of a line has no box of its own in some engines.
            if (box.width === 0 || !node.data[i]?.trim()) continue;
            if (box.top > top + 8) text += "|";
            top = box.top;
            text += node.data[i];
          }
        }
        return text;
      }),
    ),
  );

/** How wide the page is, and how wide plain text alone makes it: an address may stick out by itself. */
const widths = (page: Page) =>
  page.evaluate(() => ({
    page: document.documentElement.scrollWidth,
    plain: Math.max(
      innerWidth,
      ...[...document.querySelectorAll("[data-plain]")].map(
        (el) => el.getBoundingClientRect().left + el.scrollWidth,
      ),
    ),
  }));

for (const scene of ["Unspaced", "Hyphens", "RightToLeft", "Thai"]) {
  test(`breaks its lines where plain text does, on a phone too: ${scene}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    const root = await open(page, scene, { hydrate: "never" });
    for (const when of ["at the start", "at the end"]) {
      for (const [ours, plain] of await lines(page)) {
        // In some fonts the Arabic text fits on one line.
        if (scene !== "RightToLeft") expect(plain, when).toContain("|");
        expect(ours, when).toBe(plain);
      }
      const { page: all, plain } = await widths(page);
      expect(all, when).toBeLessThanOrEqual(plain);
      if (scene !== "Unspaced") expect(all, when).toBe(320);
      await expect.poll(() => running(root)).toBe(0);
    }
  });
}

test("keeps to where the page allows a line to break", { tag: "@engines" }, async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page, "Kept");
  const [keepAll, ...nowrap] = await lines(page);
  // Firefox needs our own marks for it, and those know nothing of keep-all. The docs say so.
  if (browserName !== "firefox") expect(keepAll?.[0]).toBe(keepAll?.[1]);
  expect(nowrap).toHaveLength(2);
  for (const [ours, plain] of nowrap) {
    expect(plain).not.toContain("|");
    expect(ours).toBe(plain);
  }
});

test("shows its marks on every line of a run without spaces", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  const root = await open(page, "Thai", { hydrate: "never" });
  await rewind(root);
  const run = root.locator("[data-scramble-text-run]");
  /** How many pixels of each line aren't the page's, at a moment of the effect's clock. */
  const inked = async (at: number) => {
    await page.evaluate(
      (at) => (window as unknown as { setTime: (at: number) => void }).setTime(at),
      at,
    );
    const boxes = await run.evaluate((el) =>
      [...el.getClientRects()].map(({ x, y, width, height }) => ({ x, y, width, height })),
    );
    expect(boxes.length).toBeGreaterThan(2);
    const counts: number[] = [];
    for (const box of boxes) {
      const { width, height, at: pixel } = await picture(page, box);
      const paper = pixel(0, 0);
      let count = 0;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          if (pixel(x, y).some((c, i) => Math.abs(c - (paper[i] ?? 0)) > 24)) count++;
        }
      }
      counts.push(count);
    }
    return counts;
  };
  // Its one start is at .153 s, and each of the three marks after it stands for 60 ms.
  for (const at of [0, 180, 240, 300]) {
    for (const count of await inked(at)) expect(count, `at ${at} ms`).toBeGreaterThan(20);
  }
});

test("counts as painted from the start, though its letters still wait", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium reports the paint of text cut into letters");
  await noteFirstFrame(page);
  const root = await open(page, "Headline", { hydrate: "never" });
  await expect.poll(() => running(root)).toBe(0);
  // The last letter lands after .96 s. Not "first paint": hidden letters would delay that as well.
  expect(await largestPaint(page)).toBeLessThan(500);
});

/** Counts the runs that a pointer or keyboard focus begins, from now on. */
const countRuns = (root: Locator) =>
  root.evaluate((el) => {
    let runs = 0;
    const name = "data-scramble-text-hover";
    new MutationObserver((changes) => {
      for (const { oldValue } of changes) if (oldValue === null) runs++;
    }).observe(el, { attributeFilter: [name], attributeOldValue: true });
    Object.assign(window, { runs: () => runs });
  });
const runs = (page: Page) =>
  page.evaluate(() => (window as unknown as { runs: () => number }).runs());

test("plays once when the pointer enters the button's padding, and moves nothing", {
  tag: "@engines",
}, async ({ page }) => {
  await watch(page, "button, a, [data-glowyx-scramble-text], [data-scramble-text-cell]");
  const root = await open(page, "Near");
  const label = root.first();
  await countRuns(label);
  await expectShown(label, ["letter"]);
  const button = page.getByRole("button", { name: "Contact us" });
  await button.hover({ position: { x: 10, y: 10 } });
  await expect(label).toHaveAttribute("data-scramble-text-hover", "");
  // To the label itself and back into the padding.
  await label.hover();
  await button.hover({ position: { x: 5, y: 5 } });
  await expect(button).toBeVisible();
  await expect(label).not.toHaveAttribute("data-scramble-text-hover");
  await expectShown(label, ["letter"]);
  expect(await runs(page)).toBe(1);
  expect(await places(page)).toBe(1);
});

test("takes a letter away only while its marks run, and shows the label within 0.3 s", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Held");
  await page.getByRole("button").hover();
  await expect(root).toHaveAttribute("data-scramble-text-hover", "");
  await rewind(root);
  const times = Array.from({ length: 400 }, (_, i) => 9_900 + i * 2);
  await expectShown(root, ["letter", "mark 0", "mark 1", "mark 2"], times);
  // At no time are letters and marks missing both, and by then all letters are back.
  await expectShown(root, ["letter"], [10_300]);
  await expectShown(root, ["letter"], [9_999]);
});

test("plays for the keyboard, and once for a click", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Near");
  const label = root.first();
  await countRuns(label);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button")).toBeFocused();
  await expect.poll(() => runs(page)).toBe(1);
  await expect(label).not.toHaveAttribute("data-scramble-text-hover");
  await page.keyboard.press("Tab");
  await page.getByRole("button").click();
  await expect.poll(() => runs(page)).toBe(2);
  // Longer than a run, so that a second one would have begun.
  await page.waitForTimeout(1200);
  expect(await runs(page)).toBe(2);
});

test("plays as it is seen and again on hover when it is told both", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Near");
  const link = page.getByRole("link", { name: "Work" });
  const root = link.locator("[data-glowyx-scramble-text]");
  await expect(root).toHaveAttribute("data-reveal", "done");
  await link.hover();
  await expect(root).toHaveAttribute("data-reveal", "playing");
  await expect(root).toHaveAttribute("data-reveal", "done");
});

test("answers no pointer with reduced motion", { tag: "@engines" }, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const root = await open(page, "Near");
  await countRuns(root.first());
  await page.getByRole("button").hover();
  await page.getByRole("link", { name: "Notes" }).hover();
  await page.waitForTimeout(200);
  expect(await runs(page)).toBe(0);
});
