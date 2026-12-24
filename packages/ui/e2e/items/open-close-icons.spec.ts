import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/open-close-icons.fixture");

/** Presses the button and holds the page at some times of what that starts, in ms, to measure there. */
const during = (page: Page, id: string, part: string, times: number[]) =>
  page.getByTestId(id).evaluate(
    async (svg, { part, times }) => {
      const line = svg.querySelector(`[data-slot=${part}]`) as SVGGraphicsElement;
      const grid = () => (svg as SVGSVGElement).getScreenCTM()?.inverse();
      const measure = () => {
        const matrix = line.getScreenCTM() ?? new DOMMatrix();
        const angle = (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI;
        if (!(line instanceof SVGPathElement)) return { angle, x: 0, y: 0 };
        // Where the line ends that is drawn so far.
        const drawn = Number.parseFloat(getComputedStyle(line).strokeDasharray);
        const { x, y } = line
          .getPointAtLength(drawn)
          .matrixTransform(matrix)
          .matrixTransform(grid());
        return { angle, x, y };
      };
      document.querySelector("button")?.click();
      await new Promise(requestAnimationFrame);
      const animations = document.getAnimations();
      const seen = times.map((time) => {
        for (const animation of animations) {
          animation.pause();
          animation.currentTime = time;
        }
        return measure();
      });
      for (const animation of animations) animation.finish();
      return [...seen, measure()];
    },
    { part, times },
  );

test("the shackle turns round its foot, which never leaves the lock", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  const seen = await during(page, "lock", "lock-toggle-icon-shackle", [60, 120]);
  for (const { x, y } of seen) {
    expect(x).toBeCloseTo(8, 0);
    // The body's upper line is at 12 and 2 units thick.
    expect(Math.abs(y - 12)).toBeLessThan(0.8);
  }
  expect(seen.at(-1)?.angle).toBeCloseTo(-18, 1);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`the receiver lies down by 135 degrees in a page that runs ${dir}`, async ({ page }) => {
    await open(page, { dir });
    const seen = await during(page, "phone", "phone-toggle-icon-receiver", []);
    expect(seen.at(-1)?.angle).toBeCloseTo(135, 1);
  });
}

test("a folder follows its trigger, and the name beside it doesn't move", async ({ page }) => {
  await open(page);
  const front = page.locator("[data-slot=folder-toggle-icon-front]");
  const sheet = page.locator("[data-slot=folder-toggle-icon-sheet]");
  const name = page.getByText("Photographs");
  const before = await name.boundingBox();
  await expect(front).toHaveCSS("opacity", "0");
  await expect(sheet).toHaveCSS("opacity", "0");
  await page.getByRole("button", { name: "Photographs" }).click();
  await expect(front).toHaveCSS("opacity", "1");
  await expect(sheet).toHaveCSS("opacity", "1");
  expect(await name.boundingBox()).toEqual(before);
  await page.getByRole("button", { name: "Photographs" }).click();
  await expect(front).toHaveCSS("opacity", "0");
  expect(await name.boundingBox()).toEqual(before);
});

test("the flap of a letter is there until it lies down again", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const flap = page.locator("[data-slot=mail-toggle-icon-flap]");
  const at = (time: number) =>
    flap.evaluate(async (line, time) => {
      document.querySelector("button")?.click();
      await new Promise(requestAnimationFrame);
      const animations = document.getAnimations();
      for (const animation of animations) {
        animation.pause();
        animation.currentTime = time;
      }
      const opacity = Number(getComputedStyle(line).opacity);
      for (const animation of animations) animation.finish();
      return [opacity, Number(getComputedStyle(line).opacity)];
    }, time);
  await expect(flap).toHaveCSS("opacity", "0");
  expect(await at(20)).toEqual([1, 1]);
  expect(await at(180)).toEqual([1, 0]);
});
