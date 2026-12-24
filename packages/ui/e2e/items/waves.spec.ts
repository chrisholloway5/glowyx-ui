import { expect, type Page, test } from "@playwright/test";
import {
  animations,
  expectGoesOnFromPause,
  itemPage,
  states,
  testEffectPage,
  worstContrast,
} from "./page.js";

const { open } = itemPage("waves");
testEffectPage("waves", open, { scene: "Hero", continuous: true });

test("fills its section, lets clicks through, and is gone on paper and in forced colours", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  const root = await open(page, "Hero");
  const section = page.locator("section");
  expect(await root.boundingBox()).toEqual(await section.boundingBox());
  // Nothing but light is in the corner, so a click there is the section's.
  const hit = await section.evaluate((el) => {
    const { right, bottom } = el.getBoundingClientRect();
    return document.elementFromPoint(right - 4, bottom - 4) === el;
  });
  expect(hit).toBe(true);
  await page.emulateMedia({ media: "print" });
  await expect(root).toBeHidden();
  if (browserName === "webkit") return; // It has no forced colours.
  await page.emulateMedia({ media: "screen", forcedColors: "active" });
  await expect(root).toBeHidden();
});

test("paints three colours from the crest down, and one more on each nearer swell", {
  tag: "@engines",
}, async ({ page }) => {
  for (const [scene, colours] of [
    ["Bare", ["var(--glow-1)", "var(--glow-2)", "var(--glow-3)"]],
    ["Coloured", ["red", "blue", "lime"]],
  ] as const) {
    const root = await open(page, scene);
    const { painted, wanted } = await root.evaluate((el, colours) => {
      const wanted = colours.map((colour) => {
        const probe = document.createElement("span");
        probe.style.color = colour;
        document.body.append(probe);
        const { color } = getComputedStyle(probe);
        probe.remove();
        return color;
      });
      const painted = [...el.querySelectorAll("[data-waves-swell]")].map((swell) =>
        [...swell.querySelectorAll("path")].map((path) => getComputedStyle(path).stroke),
      );
      return { painted, wanted };
    }, colours);
    expect(new Set(wanted).size, scene).toBe(3);
    expect(painted, scene).toEqual([wanted.slice(0, 1), wanted.slice(0, 2), wanted]);
  }
});

test("each swell moves at its own pace, and speed 2 halves the time of all three", {
  tag: "@engines",
}, async ({ page }) => {
  for (const [scene, seconds] of [
    ["Bare", [34, 27, 20]],
    ["Quick", [17, 13.5, 10]],
  ] as const) {
    const root = await open(page, scene);
    await expect.poll(() => states(root), scene).toEqual(["running", "running", "running"]);
    expect(
      (await animations(root)).map((animation) => animation.seconds),
      scene,
    ).toEqual(seconds);
  }
});

/** The largest difference in any colour channel of two pictures of one size, from 0 to 255. */
function difference(page: Page, one: Buffer, other: Buffer): Promise<number> {
  return page.evaluate(
    async (pictures) => {
      const [a, b] = await Promise.all(
        pictures.map(async (png) => {
          const image = new Image();
          image.src = `data:image/png;base64,${png}`;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext("2d");
          context?.drawImage(image, 0, 0);
          return context?.getImageData(0, 0, image.width, image.height).data;
        }),
      );
      if (!a || !b || a.length !== b.length) throw new Error("The pictures differ in size");
      let most = 0;
      for (let i = 0; i < a.length; i++) most = Math.max(most, Math.abs((a[i] ?? 0) - (b[i] ?? 0)));
      return most;
    },
    [one.toString("base64"), other.toString("base64")],
  );
}

/** Stops every animation in the page at a share of its cycle, from 0 to 1. */
async function hold(page: Page, share: number): Promise<void> {
  await page.evaluate(async (at) => {
    const all = document.getAnimations();
    if (!all.length) throw new Error("Nothing to hold");
    for (const animation of all) {
      animation.pause();
      animation.currentTime = at * Number(animation.effect?.getComputedTiming().duration);
    }
    await Promise.all(all.map((animation) => animation.ready));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, share);
}

test("shows its first frame when it stands still, and without script", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 480 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Bare");
  const still = await page.screenshot();
  // Chromium now and then draws the same frame with a blur that differs by up to 9 of 255. A swell that
  // has moved by a five-hundredth of its period differs by 20.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, "Bare", { hydrate: "never" });
  await page.waitForTimeout(2000);
  expect(await difference(page, still, await page.screenshot())).toBeLessThanOrEqual(12);
  await open(page, "Bare");
  await hold(page, 0);
  expect(await difference(page, still, await page.screenshot())).toBeLessThanOrEqual(12);
  // And there is something to compare: a third of the way on, the light is elsewhere.
  await hold(page, 0.33);
  expect(await difference(page, still, await page.screenshot())).toBeGreaterThan(20);
});

test("pausing holds the frame it is on, and playing goes on from there", {
  tag: "@engines",
}, async ({ page }) => {
  await expectGoesOnFromPause(page, await open(page, "Hero"));
});

test("the end of a period is its beginning again", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 480 });
  await open(page, "Bare");
  await hold(page, 0);
  const start = await page.screenshot();
  await hold(page, 0.99999);
  // Smoothing along the crests makes up to 16 of 255, which doesn't show. A crest that jumps makes 30 and more.
  expect(await difference(page, start, await page.screenshot())).toBeLessThanOrEqual(20);
});

for (const dark of [false, true]) {
  test(`muted text stays readable anywhere on it, ${dark ? "dark" : "light"}`, {
    tag: "@engines",
  }, async ({ page }) => {
    test.setTimeout(90_000);
    for (const [width, height] of [
      [640, 288],
      [320, 560],
      [960, 480],
      [1440, 800],
    ] as const) {
      await page.setViewportSize({ width, height });
      await open(page, "Bare", { dark });
      const worst = await worstContrast(
        page,
        page.locator("section"),
        "var(--muted-foreground)",
        [0, 5, 10, 17, 26],
      );
      expect(worst, `${width} × ${height}`).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test("a style sinks the swells, or hangs them from the top", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 960, height: 480 });
  const near = page.locator("[data-waves-swell]").nth(2);
  // The highest crest of the near swell is 96 px above the root's lower edge.
  await open(page, "Bare");
  expect((await near.boundingBox())?.y).toBeCloseTo(480 - 96, 0);
  await open(page, "Sunk");
  expect((await near.boundingBox())?.y).toBeCloseTo(480 + 64 - 96, 0);
  await open(page, "FromTheTop");
  const box = await near.boundingBox();
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeCloseTo(96, 0);
});

test.describe("in a very wide window", () => {
  test.use({ viewport: { width: 5120, height: 480 }, deviceScaleFactor: 1 });

  test("all three swells reach the edge, at the end of their periods too", {
    tag: "@engines",
  }, async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, "Bare");
    for (const share of [0, 0.5, 0.99999]) {
      await hold(page, share);
      const clip = { x: 5119, y: 0, width: 1, height: 480 };
      const png = (await page.screenshot({ clip })).toString("base64");
      const crests = await page.evaluate(async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const context = document.createElement("canvas").getContext("2d");
        if (!context) throw new Error("No 2D context");
        context.canvas.width = 1;
        context.canvas.height = image.height;
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, 1, image.height).data;
        const channels = (y: number) => pixels.subarray(y * 4, y * 4 + 3);
        let found = 0;
        // A crest is a step in colour within two rows. The blur below it changes far more slowly.
        for (let y = 2; y < image.height; y++) {
          const above = channels(y - 2);
          if (channels(y).every((value, i) => Math.abs(value - (above[i] ?? 0)) <= 12)) continue;
          found++;
          y += 6;
        }
        return found;
      }, png);
      expect(crests, `at ${share}`).toBe(3);
    }
  });
});
