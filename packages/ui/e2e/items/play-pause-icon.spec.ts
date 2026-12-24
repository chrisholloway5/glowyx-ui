import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture(
  "../items/play-pause-icon.fixture",
  "button { color: #000; background: #fff }",
);

/** Whether each place is painted. Places are in units of the icon's grid of 24. */
const painted = async (page: Page, id: string, places: [x: number, y: number][]) => {
  const picture = (await page.getByTestId(id).screenshot()).toString("base64");
  return page.evaluate(
    async ({ picture, places }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${picture}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      [canvas.width, canvas.height] = [image.width, image.height];
      const context = canvas.getContext("2d");
      context?.drawImage(image, 0, 0);
      return places.map(([x, y]) => {
        const at = (value: number) => Math.round((value / 24) * image.width);
        return (context?.getImageData(at(x), at(y), 1, 1).data[0] ?? 255) < 128;
      });
    },
    { picture, places },
  );
};

const settled = (page: Page) =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await Promise.all(document.getAnimations().map(({ finished }) => finished));
  });

/** The middle, the triangle's tip, a corner of the square, and the place of the left bar. */
const places: [number, number][] = [
  [12, 12],
  [19, 12],
  [17, 7],
  [7.8, 12],
];

/** The middle, the triangle's left line and the right bar's outer one: a hollow shape is empty between. */
const linePlaces: [number, number][] = [
  [12, 12],
  [7, 12],
  [19, 8],
];

// The drawing is a clip-path on a part of an svg, which every engine has its own code for.
test("turns with the button's aria-pressed, from a triangle into two bars or a square", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  for (const id of ["pause", "stop"]) {
    expect(await painted(page, id, places), id).toEqual([true, true, false, true]);
  }
  expect(await painted(page, "line", linePlaces)).toEqual([false, true, false]);
  await page.getByRole("button").click();
  await settled(page);
  expect(await painted(page, "pause", places)).toEqual([false, false, true, true]);
  expect(await painted(page, "stop", places)).toEqual([true, false, true, true]);
  expect(await painted(page, "line", linePlaces)).toEqual([false, false, true]);
});

test("passes through shapes in between", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const clips = await page.getByRole("button").evaluate(async (button: HTMLElement) => {
    const shape = button.querySelector("[data-slot=play-pause-icon-shape]");
    if (!shape) throw new Error("no shape");
    const clip = () => getComputedStyle(shape).clipPath;
    const before = clip();
    button.click();
    await new Promise(requestAnimationFrame);
    const [animation] = shape.getAnimations();
    animation?.pause();
    if (animation) animation.currentTime = 60;
    const between = clip();
    animation?.finish();
    return [before, between, clip()];
  });
  expect(new Set(clips).size).toBe(3);
});

test("points to the right from right to left too, as time does on a player", async ({ page }) => {
  await open(page, { dir: "rtl" });
  expect(await painted(page, "pause", places)).toEqual([true, true, false, true]);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("changes at once", async ({ page }) => {
    await open(page);
    await page.getByRole("button").click();
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    expect(await painted(page, "pause", places)).toEqual([false, false, true, true]);
  });
});
