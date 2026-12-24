import { expect, type Locator, type Page, test } from "@playwright/test";
import { effectPage, picture, states, testEffectPage, worstContrast } from "./page.js";

const { open } = effectPage("shimmer-text");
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

for (const dark of [false, true]) {
  test(`every colour it passes through keeps 4.5:1, ${dark ? "dark" : "light"}`, async ({
    page,
  }) => {
    const root = await open(page, "Bar", { dark });
    // The light crosses in the first 1.92 s.
    const moments = Array.from({ length: 11 }, (_, i) => i * 0.2);
    for (const ground of ["var(--background)", "var(--card)", "var(--muted)"]) {
      const worst = await worstContrast(page, root, ground, moments);
      expect(worst, ground).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test("the light crosses in reading order, then rests", async ({ page }) => {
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

test("keeps the tails and slanted ends of a tight line", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Tails");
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

test("holds its place off screen, goes out when paused, and starts from the beginning", async ({
  page,
}) => {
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

test("the light is out under reduced motion, without script and at duration 0", async ({
  page,
}) => {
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

test("selected text can be read as well as plain text", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const root = await open(page, "Status");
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

test("prints in its resting colour", async ({ page }) => {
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

  test("is plain text", async ({ page }) => {
    const root = await open(page, "Status");
    expect(await root.evaluate((el) => getComputedStyle(el).backgroundImage)).toBe("none");
    const box = await root.boundingBox();
    if (!box) throw new Error("No box");
    expect((await drawn(page, box)).contrast).toBeGreaterThanOrEqual(4.5);
  });
});
