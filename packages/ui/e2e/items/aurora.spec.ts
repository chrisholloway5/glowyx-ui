import { expect, type Page, test } from "@playwright/test";
import { expectGoesOnFromPause, itemPage, picture, states, testEffectPage } from "./page.js";

const { open } = itemPage("aurora");
testEffectPage("aurora", open, { scene: "Hero", continuous: true });

test("paused holds the frame Aurora is on, and it goes on from there", { tag: "@engines" }, async ({
  page,
}) => {
  await expectGoesOnFromPause(page, await open(page, "Hero"));
});

test("Aurora holds still at speed 0", { tag: "@engines" }, async ({ page }) => {
  const still = await open(page, "Still");
  const moving = page.getByTestId("moving");
  await expect.poll(() => states(moving)).toEqual(["running", "running", "running"]);
  expect(await states(still)).toEqual(["paused", "paused", "paused"]);
});

test("Aurora stops where it is at speed 0, and goes on from there", { tag: "@engines" }, async ({
  page,
}) => {
  const root = await open(page, "Paced");
  await expect.poll(() => states(root)).toEqual(["running", "running", "running"]);
  // Well into the drift, where another duration means another place.
  await root.evaluate((el) => {
    for (const animation of el.getAnimations({ subtree: true })) animation.currentTime = 6000;
  });
  /** Where the lights are just before the button is pressed, and two frames later. */
  const press = () =>
    root.evaluate(async (el) => {
      const places = () =>
        el
          .getAnimations({ subtree: true })
          .map((animation) => Number(animation.effect?.getComputedTiming().progress));
      const before = places();
      document.querySelector("button")?.click();
      // Read in the page: on a busy machine a second or two can pass between two calls from here.
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return { before, after: places() };
    });
  const expectNear = ({ before, after }: Awaited<ReturnType<typeof press>>) => {
    expect(after).toHaveLength(3);
    after.forEach((place, i) => {
      expect(Math.abs(place - (before[i] ?? Number.NaN))).toBeLessThan(0.1);
    });
  };
  expectNear(await press());
  await expect.poll(() => states(root)).toEqual(["paused", "paused", "paused"]);
  expectNear(await press());
  await expect.poll(() => states(root)).toEqual(["running", "running", "running"]);
});

/** The least contrast between `text`, a colour variable, and a line of it anywhere in the hero. */
async function leastContrast(page: Page, text: string): Promise<number> {
  const png = (await page.getByTestId("hero").screenshot({ scale: "css" })).toString("base64");
  return page.evaluate(
    async ([base64, name]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("No canvas");
      const linear = Array.from({ length: 256 }, (_, value) =>
        value <= 10 ? value / 3294.6 : ((value / 255 + 0.055) / 1.055) ** 2.4,
      );
      const luminance = (pixels: Uint8ClampedArray, at: number) =>
        0.2126 * (linear[pixels[at] ?? 0] ?? 0) +
        0.7152 * (linear[pixels[at + 1] ?? 0] ?? 0) +
        0.0722 * (linear[pixels[at + 2] ?? 0] ?? 0);
      context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(name);
      context.fillRect(0, 0, 1, 1);
      const ink = luminance(context.getImageData(0, 0, 1, 1).data, 0);
      context.drawImage(image, 0, 0);
      // Where a hero has its text: clear of the edges, by the padding.
      const [x, y] = [24, 144];
      const { data } = context.getImageData(x, y, image.width - 2 * x, image.height - 2 * y);
      let least = 21;
      for (let at = 0; at < data.length; at += 4) {
        const paper = luminance(data, at);
        least = Math.min(least, (Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05));
      }
      return least;
    },
    [png, text] as const,
  );
}

test.describe("on a desktop", () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  for (const mode of ["light", "dark"] as const) {
    test(`muted text keeps 4.5:1 over Aurora as its layers meet, in ${mode} mode`, {
      tag: "@engines",
    }, async ({ page }) => {
      test.slow(); // Twenty-one pictures of a large screen.
      const aurora = await open(page, "Hero", { dark: mode === "dark" });
      await page.addStyleTag({
        content: "[data-testid=hero]{height:900px}[data-testid=hero] h1{visibility:hidden}",
      });
      await expect.poll(() => states(aurora)).toEqual(["running", "running", "running"]);
      // Twice the longest drift, and three moments much later at which the layers lie closest.
      const seconds = [...Array.from({ length: 18 }, (_, i) => i * 4), 1666, 9044, 9177];
      for (const at of seconds) {
        await aurora.evaluate(async (root, time) => {
          for (const animation of root.getAnimations({ subtree: true })) {
            animation.pause();
            animation.currentTime = time;
          }
          await new Promise((resolve) => requestAnimationFrame(resolve));
        }, at * 1000);
        expect(
          await leastContrast(page, "--muted-foreground"),
          `${at} seconds in`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  // Chromium lets the light past a rounded parent's corners unless Aurora has them too.
  test("Aurora keeps to the rounded corners of its parent", { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, "Rounded", { dark: true });
    await page.addStyleTag({ content: "body{background:black}" });
    const box = page.getByTestId("rounded");
    await box.scrollIntoViewIfNeeded();
    const rect = await box.boundingBox();
    if (!rect) throw new Error("No box");
    const { at, width, height } = await picture(page, rect);
    expect(at(width / 2, height - 3)).not.toEqual([0, 0, 0]);
    for (const [x, y] of [
      [2, 2],
      [width - 3, 2],
      [2, height - 3],
      [width - 3, height - 3],
    ] as const) {
      expect(at(x, y), `${x}, ${y}`).toEqual([0, 0, 0]);
    }
  });
});

test("Aurora stays inside a parent with the three declarations its page names", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Hero");
  const hero = await page.getByTestId("hero").boundingBox();
  expect(hero?.height).toBeGreaterThan(0);
  expect(await page.getByTestId("aurora").boundingBox()).toEqual(hero);
  // Behind the words, and out of the pointer's way.
  const top = await page.getByText("Build something").evaluate((heading) => {
    const box = heading.getBoundingClientRect();
    const hit = document.elementFromPoint(box.right - 5, box.top + box.height / 2);
    return hit === heading;
  });
  expect(top).toBe(true);
});
