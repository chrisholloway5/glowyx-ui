import { expect, type Locator, type Page, test } from "@playwright/test";
import { expectGoesOnFromPause, itemPage, picture, testEffectPage } from "./page.js";

const { open } = itemPage("media-text");
testEffectPage("media-text", open, { scene: "Drift", continuous: true });
const tag = "@engines";

/** What is painted from two pixels above and left of an element to two below and right of it. */
async function look(page: Page, element: Locator) {
  const area = await element.boundingBox();
  if (!area) throw new Error("No box");
  const [x, y] = [Math.floor(area.x) - 2, Math.floor(area.y) - 2];
  return picture(page, {
    x,
    y,
    width: Math.ceil(area.x + area.width) + 2 - x,
    height: Math.ceil(area.y + area.height) + 2 - y,
  });
}
type Look = Awaited<ReturnType<typeof look>>;
const far = (one: number[], other: number[]) =>
  Math.max(...one.map((value, i) => Math.abs(value - (other[i] ?? 0))));
/** The colours in it that cover more than a hundredth of it, the most frequent first. */
function colours({ width, height, at }: Look, from = 0, to = height) {
  const counts = new Map<string, number>();
  for (let y = from; y < to; y++) {
    for (let x = 0; x < width; x++) {
      const colour = at(x, y).join();
      counts.set(colour, (counts.get(colour) ?? 0) + 1);
    }
  }
  return [...counts]
    .filter(([, count]) => count > (width * (to - from)) / 100)
    .sort((a, b) => b[1] - a[1])
    .map(([colour]) => colour);
}

test("goes on from where it was held", { tag }, async ({ page }) => {
  await expectGoesOnFromPause(page, await open(page, "Drift"));
  await expectGoesOnFromPause(page, await open(page, "Layer"));
});

for (const dark of [false, true]) {
  test(`shows the media in the letters and nowhere else: ${dark ? "dark" : "light"}`, {
    tag,
  }, async ({ page }) => {
    for (const scene of ["Light", "Card", "Coloured", "Slanted"]) {
      const seen = await look(page, await open(page, scene, { dark }));
      const outside = seen.at(0, 0);
      expect(colours(seen)).toEqual([outside.join(), "0,255,0"]);
      // No line of it along the edge, and no letter that reaches it, which would be cut.
      for (let x = 0; x < seen.width; x++) {
        for (const y of [1, 2, 3, seen.height - 4, seen.height - 3, seen.height - 2]) {
          expect(far(seen.at(x, y), outside), `${scene}, ${x}, ${y}`).toBeLessThan(3);
        }
      }
      for (let y = 0; y < seen.height; y++) {
        for (const x of [1, 2, 3, seen.width - 4, seen.width - 3, seen.width - 2]) {
          expect(far(seen.at(x, y), outside), `${scene}, ${x}, ${y}`).toBeLessThan(3);
        }
      }
    }
  });
}

test("has room for letters that lean out of their box", { tag }, async ({ page }) => {
  await open(page, "Slanted");
  const room = await page.locator("[data-glowyx-media-text]").evaluateAll((all) =>
    all.map((el) => {
      const range = document.createRange();
      range.selectNodeContents(el.querySelector("[data-media-text-words]") ?? el);
      const words = range.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      return { start: words.left - box.left, end: box.right - words.right, of: words.left };
    }),
  );
  // In both, at the same place as without the room.
  for (const { start, end, of } of room) {
    expect(start).toBeGreaterThan(20);
    expect(end).toBeGreaterThan(20);
    expect(of).toBeCloseTo(24, 0);
  }
});

test("lays one picture behind both lines", { tag }, async ({ page }) => {
  const seen = await look(page, await open(page, "Lines"));
  const middle = Math.round(seen.height / 2);
  expect(colours(seen, 0, middle - 12)[1]).toBe("255,0,0");
  expect(colours(seen, middle + 12)[1]).toBe("0,0,255");
});

test("paints the letters in the text's colour when no picture comes", { tag }, async ({ page }) => {
  const root = await open(page, "Broken");
  const seen = await look(page, root);
  const ink = await root.evaluate((el) => {
    const context = document.createElement("canvas").getContext("2d");
    if (!context) throw new Error("No 2D context");
    context.fillStyle = getComputedStyle(el).color;
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
  });
  const letters = colours(seen)[1]?.split(",").map(Number) ?? [];
  expect(far(letters, ink)).toBeLessThan(3);
});

test("is plain text in forced colours", { tag }, async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari has no forced colours");
  await page.emulateMedia({ forcedColors: "active" });
  for (const scene of ["Drift", "Layer"]) {
    const seen = await look(page, await open(page, scene));
    expect(colours(seen).sort()).toEqual(["0,0,0", "255,255,255"]);
  }
});

test("stays on one line where its parent is as wide as the words", { tag }, async ({ page }) => {
  await open(page, "Fitting");
  const lines = await page.locator("[data-glowyx-media-text]").evaluateAll((all) =>
    all.map((el) => {
      const range = document.createRange();
      range.selectNodeContents(el.querySelector("[data-media-text-words]") ?? el);
      const tops = [...range.getClientRects()].filter(({ width }) => width > 0);
      return new Set(tops.map(({ top }) => Math.round(top))).size;
    }),
  );
  expect(lines).toEqual(lines.map(() => 1));
});

test("breaks a word that is longer than the screen", { tag }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Long");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const boxes = await page.locator("[data-glowyx-media-text]").evaluateAll((all) =>
    all.map((el) => {
      const range = document.createRange();
      range.selectNodeContents(el.querySelector("[data-media-text-words]") ?? el);
      const box = el.getBoundingClientRect();
      const words = range.getBoundingClientRect();
      return words.left >= box.left && words.right <= box.right && box.height > 500;
    }),
  );
  expect(boxes).toEqual([true, true]);
});

test("stands on the line of the words beside it, and covers none", { tag }, async ({ page }) => {
  await open(page, "Sentence");
  const sentence = page.locator("p");
  const feet = await sentence.evaluate((el) => {
    const words = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const feet: number[] = [];
    for (let node = words.nextNode(); node; node = words.nextNode()) {
      if (!node.textContent?.trim() || node.parentElement?.localName === "style") continue;
      const range = document.createRange();
      range.selectNode(node);
      feet.push(range.getBoundingClientRect().bottom);
    }
    return feet;
  });
  expect(feet).toHaveLength(5);
  for (const foot of feet) expect(Math.abs(foot - (feet[0] ?? 0))).toBeLessThan(1);

  // A full stop is as large after the letters as anywhere.
  const stops = await Promise.all(
    [1, 2].map(async (at) => {
      const box = await sentence
        .locator("> span:not([data-glowyx-media-text])")
        .nth(at)
        .boundingBox();
      if (!box) throw new Error("No box");
      return box;
    }),
  );
  const ink = [];
  for (const { x, y, width, height } of stops) {
    const seen = await picture(page, { x, y, width, height });
    let dark = 0;
    for (let j = 0; j < seen.height; j++) {
      for (let i = 0; i < seen.width; i++) if (far(seen.at(i, j), [0, 0, 0]) < 60) dark++;
    }
    ink.push(dark);
  }
  expect(ink[0]).toBeGreaterThan(100);
  expect(ink[1]).toBeGreaterThan(100);
  expect(Math.abs((ink[0] ?? 0) - (ink[1] ?? 0)) / (ink[1] ?? 1)).toBeLessThan(0.25);
});

test("lets go of what lies under the room round its letters", { tag }, async ({ page }) => {
  await open(page, "Near");
  const root = await page.locator("[data-glowyx-media-text]").boundingBox();
  const button = await page.getByRole("button").boundingBox();
  if (!root || !button) throw new Error("No box");
  // The room for accents reaches over the button, which can still be pressed there.
  expect(root.y + 3).toBeLessThan(button.y + button.height);
  await page.mouse.click(button.x + 40, root.y + 3);
  await expect(page.getByRole("button", { name: "Resume motion" })).toBeVisible();
  // The words themselves can be selected.
  await page.mouse.dblclick(root.x + root.width / 2, root.y + root.height / 2);
  expect(await page.evaluate(() => String(getSelection()).trim())).toBe("Hag");
});

test("shifts the picture as the page scrolls", { tag }, async ({ page }) => {
  await open(page, "Scrolled");
  const places = () =>
    page.evaluate(() => {
      const [picture] = document.querySelectorAll("[data-glowyx-media-text]");
      const layer = document.querySelector("[data-media-text-layer]");
      if (!picture || !layer) throw new Error("Not there");
      return {
        picture: Number.parseFloat(
          getComputedStyle(picture).backgroundPositionY.replace("calc(", ""),
        ),
        layer: new DOMMatrix(getComputedStyle(layer).transform).f,
      };
    });
  await page.evaluate(() => scrollTo(0, 650));
  await expect.poll(async () => (await places()).layer).toBeLessThan(0);
  const before = await places();
  await page.evaluate(() => scrollTo(0, 1100));
  await expect.poll(async () => (await places()).layer).toBeGreaterThan(before.layer + 10);
  // A smaller percentage lays the picture lower.
  expect((await places()).picture).toBeLessThan(before.picture - 5);
});

test("plays a film on screen alone, and never with reduced motion", { tag }, async ({ page }) => {
  const film = page.locator("video");
  const paused = () => film.evaluate((video: HTMLVideoElement) => video.paused);
  await open(page, "Film");
  // Playwright's Safari plays only what the system has for it, which may be nothing.
  const known = await film.evaluate(async (video: HTMLVideoElement) => {
    while (!video.error && video.readyState === 0) await new Promise(requestAnimationFrame);
    return video.error === null;
  });
  test.skip(!known, "this browser plays no films here");
  await expect.poll(paused).toBe(false);
  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect.poll(paused).toBe(true);
  await page.getByRole("button", { name: "Resume motion" }).click();
  await expect.poll(paused).toBe(false);
  await page.evaluate(() => {
    document.body.style.paddingBottom = "300vh";
    scrollTo(0, document.body.scrollHeight);
  });
  await expect.poll(paused).toBe(true);
  await page.evaluate(() => scrollTo(0, 0));
  await expect.poll(paused).toBe(false);
  // It isn't there for the keyboard or for screen readers.
  expect(await film.evaluate((video) => video.closest("[inert][aria-hidden=true]") !== null)).toBe(
    true,
  );

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(paused).toBe(true);
  expect(await film.evaluate((video: HTMLVideoElement) => video.currentTime)).toBe(0);
  await open(page, "Film");
  await page.waitForTimeout(400);
  expect(await paused()).toBe(true);
  expect(await film.evaluate((video: HTMLVideoElement) => video.currentTime)).toBe(0);
});
