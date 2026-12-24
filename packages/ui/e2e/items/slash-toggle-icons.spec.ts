import { expect, type Page, test } from "@playwright/test";
import sharp from "sharp";
import { fixture } from "../support.js";

const open = fixture("../items/slash-toggle-icons.fixture");

const settled = (page: Page) =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await Promise.all(document.getAnimations().map(({ finished }) => finished));
  });

/** The colours at some places of an icon's grid of 24. */
async function colours(page: Page, id: string, places: [number, number][]) {
  const image = sharp(await page.getByTestId(id).screenshot());
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });
  return places.map(([x, y]) => {
    const pixel =
      Math.floor((x / 24) * info.width) + Math.floor((y / 24) * info.height) * info.width;
    return Array.from(data.subarray(pixel * info.channels, pixel * info.channels + 3)).join(" ");
  });
}

const red = "200 0 0";
const white = "255 255 255";

test("the gap beside the line shows the button, and a pressed Mute button is struck through", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  // On the slash; and on the left edge of the microphone, which the slash crosses at 9,9.
  const places: [number, number][] = [
    [12, 12],
    [9, 11],
    [9, 7],
  ];
  expect(await colours(page, "mic", places)).toEqual([white, red, red]);
  await page.getByRole("button", { name: "Mute" }).click();
  await page.mouse.move(0, 0);
  await settled(page);
  expect(await colours(page, "mic", places)).toEqual([red, white, white]);
});

test("the bell swings once on coming on, and hangs straight before and after", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const seen = await page.getByTestId("bell").evaluate(async (svg) => {
    const button = Array.from(document.querySelectorAll("button")).find(
      ({ textContent }) => textContent === "Switch",
    );
    const bell = svg.querySelector("g[mask] path");
    if (!button || !(bell instanceof SVGPathElement)) throw new Error("no button or no bell");
    const angle = () => {
      const matrix = bell.getScreenCTM();
      return matrix ? (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI : Number.NaN;
    };
    const at = async (times: number[]) => {
      button.click();
      await new Promise(requestAnimationFrame);
      const animations = document.getAnimations();
      const angles = times.map((time) => {
        for (const animation of animations) {
          animation.pause();
          animation.currentTime = time;
        }
        return angle();
      });
      for (const animation of animations) animation.finish();
      return angles;
    };
    return { before: angle(), on: await at([80, 220, 400]), off: await at([20, 40, 60]) };
  });
  expect(seen.before).toBeCloseTo(0, 3);
  const [out = 0, back = 0, end = 1] = seen.on;
  expect(out).toBeCloseTo(14, 0);
  expect(back).toBeCloseTo(-10, 0);
  expect(end).toBeCloseTo(0, 3);
  for (const angle of seen.off) expect(angle).toBeCloseTo(0, 3);
});

test("the eye closes to its lower lid", async ({ page }) => {
  await open(page);
  const state = () =>
    page.getByTestId("eye").evaluate((svg) => {
      const find = (name: string) => {
        const part = svg.querySelector(`[data-slot=eye-toggle-icon-${name}]`);
        if (!part) throw new Error(`no ${name}`);
        return part;
      };
      const lid = find("lid").getBoundingClientRect();
      const lower = find("lid").previousElementSibling?.getBoundingClientRect();
      return {
        closed: lower !== undefined && Math.abs(lid.top - lower.top) < 0.5,
        pupil: Number(getComputedStyle(find("pupil")).opacity),
        lashes: Number.parseFloat(getComputedStyle(find("lashes")).strokeDasharray),
      };
    });
  expect(await state()).toEqual({ closed: true, pupil: 0, lashes: 2.8 });
  await page.getByRole("button", { name: "Switch" }).click();
  await settled(page);
  expect(await state()).toEqual({ closed: false, pupil: 1, lashes: 0 });
});

test("the microphone fills from below while it is on", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Switch" }).click();
  await page.mouse.move(0, 0);
  await settled(page);
  const [above, below] = await colours(page, "level", [
    [12, 6],
    [12, 11],
  ]);
  expect(below).not.toBe(above);
});
