import { expect, type Locator, type Page, test } from "@playwright/test";
import { effectPage, testEffectPage } from "./page.js";

const { open } = effectPage("scramble-text");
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

/** What each place shows now: "still", "mark 0" to "mark 2", "letter", or two of them at once. */
const shown = (root: Locator) =>
  root.evaluate((el) =>
    [...el.querySelectorAll("[data-scramble-text-cell]")].map((cell) => {
      const noise = cell.querySelector("[data-scramble-text-noise]") as Element;
      return [
        getComputedStyle(cell, "::after").visibility === "visible" ? "still" : "",
        getComputedStyle(noise).visibility === "visible" ? "noise" : "",
        / 0\.00\d*\)$/.test(getComputedStyle(cell).color) ? "" : "letter",
      ]
        .filter(Boolean)
        .join(" and ");
    }),
  );

test("a place is never empty, and goes through five states and no more", async ({ page }) => {
  const root = await open(page, "Headline", { hydrate: "never" });
  const states = await root.evaluate((el) => {
    (el as HTMLElement).style.display = "none";
    el.getBoundingClientRect();
    (el as HTMLElement).style.display = "";
    const all = el.getAnimations({ subtree: true });
    for (const animation of all) animation.pause();
    const cells = [...el.querySelectorAll("[data-scramble-text-cell]")];
    const states = cells.map(() => [] as string[]);
    for (let at = 0; at < 1600; at += 1000 / 240) {
      for (const animation of all) animation.currentTime = at;
      cells.forEach((cell, i) => {
        const noise = cell.querySelector("[data-scramble-text-noise]") as Element;
        const strip = getComputedStyle(noise, "::before");
        const y = -new DOMMatrix(strip.transform).m42;
        const now = [];
        if (getComputedStyle(cell, "::after").visibility === "visible") now.push("still");
        if (getComputedStyle(noise).visibility === "visible") {
          now.push(`mark ${Math.round((y * 3) / Number.parseFloat(strip.height))}`);
        }
        if (!/ 0\.00\d*\)$/.test(getComputedStyle(cell).color)) now.push("letter");
        states[i]?.push(...(now.length > 0 ? now : ["nothing"]));
      });
    }
    return states.map((all) => [...new Set(all)]);
  });
  expect(states).toHaveLength(26);
  for (const place of states) {
    expect(place).toEqual(["still", "mark 0", "mark 1", "mark 2", "letter"]);
  }
});

test("ends whole without script, and is copied once, without marks", async ({ page }) => {
  const root = await open(page, "Headline", { hydrate: "never" });
  await expect.poll(() => running(root)).toBe(0);
  expect(new Set(await shown(root))).toEqual(new Set(["letter"]));
  expect(await copied(page.locator("h1"))).toBe(`${text} now`);
});

test("nothing beside it moves, from the first frame to the last", async ({ page }) => {
  await watch(page, "[data-beside], [data-glowyx-scramble-text]");
  const root = await open(page, "Headline", { hydrate: 300 });
  await expect(root).toHaveAttribute("data-reveal", "done");
  expect(await places(page)).toBe(1);
});

test("is done at once when the script comes after it has ended", async ({ page }) => {
  // Otherwise it would play again whenever a tab panel that holds it is shown.
  const root = await open(page, "Headline", { hydrate: 2500 });
  await expect(root).toHaveAttribute("data-reveal", "done");
});

test("a new status comes out of the static as well", async ({ page }) => {
  const root = await open(page, "Status");
  await expect(root).toHaveAttribute("data-reveal", "done");
  await page.getByRole("button", { name: "Deploy" }).click();
  expect(await running(root)).toBeGreaterThan(0);
  await expect(page.getByRole("status")).toContainText("Deployed");
  await expect(root).toHaveAttribute("data-reveal", "done");
  expect(new Set(await shown(root))).toEqual(new Set(["letter"]));
});

test("waits below the fold as still marks, and plays when it is seen", async ({ page }) => {
  const root = await open(page, "Below");
  await expect(root).toHaveAttribute("data-reveal", "armed");
  expect(await running(root)).toBe(0);
  expect(new Set(await shown(root))).toEqual(new Set(["still"]));
  await root.scrollIntoViewIfNeeded();
  await expect(root).toHaveAttribute("data-reveal", "playing");
  await expect(root).toHaveAttribute("data-reveal", "done");
});

test("the text is simply there under reduced motion and in print", async ({ page }) => {
  for (const media of [
    { reducedMotion: "reduce" },
    { reducedMotion: null, media: "print" },
  ] as const) {
    await page.emulateMedia(media);
    const root = await open(page, "Headline");
    expect(await running(root)).toBe(0);
    expect(new Set(await shown(root))).toEqual(new Set(["letter"]));
  }
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "WebKit has no forced colours");

  test("the text is simply there", async ({ page }) => {
    const root = await open(page, "Headline");
    expect(await running(root)).toBe(0);
    expect(new Set(await shown(root))).toEqual(new Set(["letter"]));
  });
});

test("Arabic words stay joined and in order, with a number between them", async ({ page }) => {
  await open(page, "Arabic", { hydrate: "never" });
  await expectPlainOrder(page, "[data-glowyx-scramble-text] [aria-hidden]");
});

test("large type at a phone's margin makes no sideways scroll", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Edge");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("counts as painted from the start, though its letters still wait", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium reports the paint of text cut into letters");
  await noteFirstFrame(page);
  const root = await open(page, "Headline", { hydrate: "never" });
  await expect.poll(() => running(root)).toBe(0);
  // The last letter lands after .96 s. Not "first paint": hidden letters would delay that as well.
  expect(await largestPaint(page)).toBeLessThan(500);
});
