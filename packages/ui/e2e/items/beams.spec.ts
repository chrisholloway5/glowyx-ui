import { expect, type Page, test } from "@playwright/test";
import { expectGoesOnFromPause, itemPage, picture, testEffectPage, worstContrast } from "./page.js";

const { open } = itemPage("beams");
testEffectPage("beams", open, { scene: "Hero", continuous: true });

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

test("with a height of its own it stays at the top, and a link in its light still works", {
  tag: "@engines",
}, async ({ page }) => {
  const root = await open(page, "Tall");
  const { x, y, height } = (await root.boundingBox()) ?? {};
  expect({ x, y, height }).toEqual({ x: 0, y: 0, height: 900 });
  // A plain click at that place: the locator's own would wait for ever for what covers the link.
  const link = await page.getByRole("link", { name: "Read on" }).boundingBox();
  if (!link) throw new Error("The link has no box");
  await page.mouse.click(link.x + link.width / 2, link.y + link.height / 2);
  await expect(page).toHaveURL(/#there$/);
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
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await open(page, "Bare", { hydrate: "never" });
  await page.waitForTimeout(2000);
  expect(await difference(page, still, await page.screenshot())).toBeLessThanOrEqual(8);
  await open(page, "Bare");
  await hold(page, 0);
  expect(await difference(page, still, await page.screenshot())).toBeLessThanOrEqual(8);
  // And there is something to compare: a third of the way on, the light is elsewhere.
  await hold(page, 0.33);
  expect(await difference(page, still, await page.screenshot())).toBeGreaterThan(8);
});

for (const dark of [false, true]) {
  test(`its light has faded out where the section ends, ${dark ? "dark" : "light"}`, {
    tag: "@engines",
  }, async ({ page }) => {
    // The page goes on below this section in the same colour, so a cut would show as a line.
    const root = await open(page, "Hero", { dark });
    const box = await root.boundingBox();
    if (!box) throw new Error("Beams has no box");
    for (const share of [0, 0.25, 0.5]) {
      await hold(page, share);
      const seam = await picture(page, { x: 0, y: box.height - 1, width: box.width, height: 2 });
      let step = 0;
      for (let x = 0; x < seam.width; x++) {
        const below = seam.at(x, 1);
        seam.at(x, 0).forEach((value, i) => {
          step = Math.max(step, Math.abs(value - (below[i] ?? Number.NaN)));
        });
      }
      expect(step, `at ${share} of the swing`).toBeLessThanOrEqual(3);
    }
  });
}

test("pausing holds the frame it is on, and playing goes on from there", {
  tag: "@engines",
}, async ({ page }) => {
  await expectGoesOnFromPause(page, await open(page, "Hero"));
});

for (const dark of [false, true]) {
  test(`muted text stays readable anywhere on it, ${dark ? "dark" : "light"}`, {
    tag: "@engines",
  }, async ({ page }) => {
    test.setTimeout(90_000);
    for (const [width, height] of [
      [320, 560],
      [320, 1200],
      [1440, 800],
    ] as const) {
      await page.setViewportSize({ width, height });
      await open(page, "Bare", { dark });
      const worst = await worstContrast(
        page,
        page.locator("section"),
        "var(--muted-foreground)",
        [0, 10, 17],
      );
      expect(worst, `${width} × ${height}`).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test("a style makes the light come from the right", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 480 });
  const edges = () =>
    page.locator("[data-beams-beam]").evaluateAll((beams) =>
      beams.map((beam) => {
        const { left, right } = beam.getBoundingClientRect();
        return { left, right };
      }),
    );
  await open(page, "Bare");
  const before = await edges();
  await open(page, "FromTheRight");
  const after = await edges();
  expect(after).toHaveLength(3);
  after.forEach(({ left }, i) => {
    expect(left).toBeCloseTo(960 - (before[i]?.right ?? Number.NaN), 0);
  });
});
