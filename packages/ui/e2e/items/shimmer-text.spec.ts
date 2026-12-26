import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage, picture, states, testEffectPage, worstContrast } from "./page.js";

const { open } = itemPage("shimmer-text");
testEffectPage("shimmer-text", open, { scene: "Status", continuous: true });

/** Where the light is: 100% and 0% are its two places outside the text. */
const place = (root: Locator) =>
  root.evaluate((el) => Number.parseFloat(getComputedStyle(el).backgroundPositionX));

/** What is drawn in an area: how wide and high its dark pixels reach, and the strongest contrast with its commonest colour. */
async function drawn(page: Page, clip: { x: number; y: number; width: number; height: number }) {
  const { at, width, height } = await picture(page, clip);
  const counts = new Map<number, number>();
  let [left, top, right, bottom] = [width, height, 0, 0];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r = 0, g = 0, b = 0] = at(x, y).map((value) => {
        const v = value / 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
      const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      counts.set(light, (counts.get(light) ?? 0) + 1);
      if (light < 0.2) {
        [left, right] = [Math.min(left, x), Math.max(right, x)];
        [top, bottom] = [Math.min(top, y), Math.max(bottom, y)];
      }
    }
  }
  const [ground = 0] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? [];
  const contrast = Math.max(
    ...[...counts.keys()].map(
      (light) => (Math.max(light, ground) + 0.05) / (Math.min(light, ground) + 0.05),
    ),
  );
  return { width: right - left, height: bottom - top, contrast };
}

/** Holds the light in the middle of its way. */
const holdMidway = (root: Locator) =>
  root.evaluate(async (el) => {
    for (const animation of el.getAnimations()) {
      animation.pause();
      animation.currentTime = 960;
      await animation.ready;
    }
  });

for (const dark of [false, true]) {
  test(`every colour it passes through keeps 4.5:1, ${dark ? "dark" : "light"}`, {
    tag: "@engines",
  }, async ({ page }) => {
    const root = await open(page, "Bar", { dark });
    // The light crosses in the first 1.92 s.
    const moments = Array.from({ length: 11 }, (_, i) => i * 0.2);
    for (const ground of ["var(--background)", "var(--card)", "var(--muted)"]) {
      const worst = await worstContrast(page, root, ground, moments);
      expect(worst, ground).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test("the light crosses in reading order, then rests", { tag: "@engines" }, async ({ page }) => {
  for (const [dir, slant, from, to] of [
    ["ltr", "linear-gradient(105deg", 100, 0],
    ["rtl", "linear-gradient(-105deg", 0, 100],
  ] as const) {
    const root = await open(page, "Status", { dir });
    await expect(root).not.toHaveAttribute("data-paused");
    expect(await root.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain(slant);
    for (const [at, expected] of [
      [0, from],
      [960, 50],
      [1920, to],
      [3000, to],
    ] as const) {
      await root.evaluate((el, at) => {
        for (const animation of el.getAnimations()) {
          animation.pause();
          animation.currentTime = at;
        }
      }, at);
      expect(await place(root), `${dir}, ${at} ms`).toBeCloseTo(expected, 1);
    }
  }
});

test("keeps the tails and slanted ends of a tight line", { tag: "@engines" }, async ({ page }) => {
  await holdMidway(await open(page, "Tails"));
  const ink = async (i: number) => {
    const box = await page.locator("[data-line]").nth(i).boundingBox();
    if (!box) throw new Error("No box");
    const { x, y, width, height } = box;
    return drawn(page, { x: x - 20, y: y - 20, width: width + 40, height: height + 40 });
  };
  const [lit, black] = [await ink(0), await ink(1)];
  expect(black.height).toBeGreaterThan(30);
  expect(Math.abs(lit.height - black.height), "tails").toBeLessThanOrEqual(1);
  expect(Math.abs(lit.width - black.width), "the slanted f").toBeLessThanOrEqual(1);
});

test("stays on one line in a box that is as wide as its words", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Fitted");
  for (const box of ["float", "inline-block", "fit-content", "flex item"]) {
    const lines = await page.locator(`[data-box="${box}"] > span`).evaluateAll((spans) =>
      spans.map((span) => {
        const words = document.createRange();
        words.selectNodeContents(span);
        return new Set([...words.getClientRects()].map(({ top }) => Math.round(top))).size;
      }),
    );
    expect(lines, box).toEqual([1, 1, 1]);
  }
  // The room for slanted letters pushes nothing aside.
  const [after, plain] = await page
    .locator("[data-after]")
    .evaluateAll((dots) => dots.map((dot) => dot.getBoundingClientRect().x));
  expect(after).toBeCloseTo(plain ?? Number.NaN, 0);
});

test("holds its place off screen, goes out when paused, and starts from the beginning", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Status");
  // Scrolled away in the frame that finds the light on its way: a slow machine can't miss it.
  await root.evaluate(async (el) => {
    const at = () => Number.parseFloat(getComputedStyle(el).backgroundPositionX);
    while (!(at() < 70 && at() > 40)) await new Promise(requestAnimationFrame);
    document.body.style.paddingBottom = "300vh";
    scrollTo(0, document.body.scrollHeight);
  });
  await expect(root).toHaveAttribute("data-paused", "");
  expect(await states(root)).toEqual(["paused"]);
  const held = await place(root);
  expect(held).toBeGreaterThan(0);
  expect(held).toBeLessThan(100);
  await page.waitForTimeout(200);
  expect(await place(root)).toBe(held);

  await page.evaluate(() => scrollTo(0, 0));
  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect(root).toHaveAttribute("data-paused", "asked");
  expect(await place(root)).toBe(100);
  expect(await root.evaluate((el) => el.getAnimations().length)).toBe(0);
  const { at, elapsed } = await root.evaluate(async (el) => {
    const start = performance.now();
    document.querySelector("button")?.click();
    while (el.hasAttribute("data-paused")) await new Promise(requestAnimationFrame);
    const at = Number(el.getAnimations()[0]?.currentTime);
    return { at, elapsed: performance.now() - start };
  });
  expect(at).toBeLessThanOrEqual(elapsed + 50);
});

test("the light is out under reduced motion, without script and at duration 0", {
  tag: "@engines",
}, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await place(await open(page, "Status"))).toBe(100);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const still = await open(page, "Status", { hydrate: "never" });
  await page.waitForTimeout(500);
  expect(await place(still)).toBe(100);
  const unlit = await open(page, "Unlit");
  await page.waitForTimeout(500);
  expect(await place(unlit)).toBe(100);
});

test("elements inside it that hide the light keep their words", { tag: "@engines" }, async ({
  page,
}) => {
  // In from the edges, where a border or a round corner would count as words.
  const words = async (element: Locator) => {
    const box = await element.boundingBox();
    if (!box) throw new Error("No box");
    const { x, y, width, height } = box;
    return (await drawn(page, { x: x + 6, y: y + 4, width: width - 12, height: height - 8 }))
      .contrast;
  };
  await holdMidway(await open(page, "Labels"));
  for (const slot of ["kbd", "badge"]) {
    expect(await words(page.locator(`[data-slot=${slot}]`)), slot).toBeGreaterThan(3);
  }
  // What the docs tell people to do with an element of their own.
  await open(page, "Boxes");
  for (const way of ["in a block", "with a fill"]) {
    expect(await words(page.locator(`[data-box="${way}"]`)), way).toBeGreaterThan(3);
  }
});

/** How many pixels of a block are clearly red: the front of the light. */
async function coral(page: Page, block: Locator) {
  const box = await block.boundingBox();
  if (!box) throw new Error("No box");
  const { at, width, height } = await picture(page, box);
  let found = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r = 0, , b = 0] = at(x, y);
      if (r - b > 25) found++;
    }
  }
  return found;
}

test("a tall block is evenly coloured while the light is out", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Tall");
  const unlit = page.locator("[data-glowyx-shimmer-text]").nth(1);
  expect(await coral(page, unlit), "at duration 0").toBe(0);
  await holdMidway(root);
  expect(await coral(page, root), "lit").toBeGreaterThan(0);
  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect(root).toHaveAttribute("data-paused", "asked");
  expect(await coral(page, root), "paused").toBe(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await coral(page, await open(page, "Tall")), "under reduced motion").toBe(0);
});

test.describe("without script", () => {
  test.use({ javaScriptEnabled: false });

  // Read, not looked at: with script off, Firefox can't open a picture in the page.
  test("the words are plain text", { tag: "@engines" }, async ({ page }) => {
    const root = await open(page, "Tall", { hydrate: "never" });
    const { ground, fill, colour } = await root.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        ground: style.backgroundImage,
        fill: style.webkitTextFillColor,
        colour: style.color,
      };
    });
    expect([ground, fill]).toEqual(["none", colour]);
  });
});

test("new colours and words don't start the light again", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Live");
  await expect(root).not.toHaveAttribute("data-paused");
  const { before, after, elapsed } = await root.evaluate(async (el) => {
    const now = () => Number(el.getAnimations()[0]?.currentTime);
    while (!(now() > 500)) await new Promise(requestAnimationFrame);
    const [before, start] = [now(), performance.now()];
    document.querySelector("button")?.click();
    while (!el.textContent?.startsWith("Nearly")) await new Promise(requestAnimationFrame);
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    return { before, after: now(), elapsed: performance.now() - start };
  });
  expect(await root.evaluate((el) => el.style.getPropertyValue("--glowyx-shimmer-text-body"))).toBe(
    "green",
  );
  expect(after).toBeGreaterThanOrEqual(before);
  expect(after - before).toBeLessThan(elapsed + 100);
});

test("selected text can be read as well as plain text", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Status");
  await holdMidway(root);
  await page.evaluate(() => getSelection()?.selectAllChildren(document.body));
  const [ours, plain] = [
    await root.boundingBox(),
    await page.locator("[data-plain]").boundingBox(),
  ];
  if (!ours || !plain) throw new Error("No box");
  const [lit, usual] = [await drawn(page, ours), await drawn(page, plain)];
  expect(usual.contrast).toBeGreaterThan(2);
  expect(lit.contrast).toBeGreaterThan(usual.contrast * 0.8);
});

test("prints in its resting colour", { tag: "@engines" }, async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  const root = await open(page, "Status");
  const { fill, muted, ground } = await root.evaluate((el) => {
    const probe = document.createElement("i");
    probe.style.color = "var(--muted-foreground)";
    el.after(probe);
    const style = getComputedStyle(el);
    return {
      fill: style.webkitTextFillColor,
      muted: getComputedStyle(probe).color,
      ground: style.backgroundImage,
    };
  });
  expect([fill, ground]).toEqual([muted, "none"]);
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test.skip(({ browserName }) => browserName === "webkit", "WebKit has no forced colours");

  test("is plain text", { tag: "@engines" }, async ({ page }) => {
    const root = await open(page, "Status");
    expect(await root.evaluate((el) => getComputedStyle(el).backgroundImage)).toBe("none");
    const box = await root.boundingBox();
    if (!box) throw new Error("No box");
    expect((await drawn(page, box)).contrast).toBeGreaterThanOrEqual(4.5);
  });
});
