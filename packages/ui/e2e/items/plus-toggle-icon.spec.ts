import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/plus-toggle-icon.fixture");

/** Both ends of each line as far as its dash shows it, in units of the icon's grid, rounded to a half. */
const ends = (icon: Locator) =>
  icon.evaluate((svg) => {
    const box = svg.getBoundingClientRect();
    return Array.from(svg.querySelectorAll("path"), (path) => {
      const half = path.getTotalLength() / 2;
      const shown = Math.min(half, Number.parseFloat(getComputedStyle(path).strokeDasharray));
      // Each line is drawn as two halves from its middle. At the seam itself, engines differ in which answers.
      return [Math.min(shown, half - 0.01), half + Math.max(shown, 0.01)]
        .map((length) => {
          const point = path
            .getPointAtLength(length)
            .matrixTransform(path.getScreenCTM() ?? undefined);
          const grid = (px: number) => Math.round((px / box.width) * 48) / 2 || 0;
          return `${grid(point.x - box.left)},${grid(point.y - box.top)}`;
        })
        .sort();
    });
  });

const settled = (page: Page) =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await Promise.all(document.getAnimations().map(({ finished }) => finished));
  });

const plus = [
  ["12,19", "12,5"],
  ["19,12", "5,12"],
];
const minus = [
  ["19,12", "5,12"],
  ["12,12", "12,12"],
];

test("follows the trigger of an Accordion, and stays still when the page opens", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  const icon = page.getByTestId("in-an-accordion");
  expect(await ends(icon)).toEqual(plus);
  await page.getByRole("button", { name: "Can I change my order?" }).click();
  await settled(page);
  expect(await ends(icon)).toEqual(minus);
});

test("becomes a minus, a cross and a tick from the same plus", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  for (const id of ["minus", "cross", "check"]) {
    expect(await ends(page.getByTestId(id)), id).toEqual(plus);
  }
  await page.getByRole("button", { name: "Switch" }).click();
  await settled(page);
  expect(await ends(page.getByTestId("minus"))).toEqual(minus);
  expect(await ends(page.getByTestId("cross"))).toEqual([
    ["17,7", "7,17"],
    ["17,17", "7,7"],
  ]);
  const [long, short] = await ends(page.getByTestId("check"));
  expect(long).toEqual(["19,7", "9,17"]);
  // The short arm ends where the long one begins.
  expect(short).toEqual(["5,12.5", "9,17"]);
});

test("the frame stands still, and holds the drawing", async ({ page }) => {
  await open(page);
  const frame = page.getByTestId("check-framed").locator("rect");
  const place = () =>
    frame.evaluate((rect) => {
      const { transform, rotate, translate, scale } = getComputedStyle(rect);
      return [transform, rotate, translate, scale, JSON.stringify(rect.getBoundingClientRect())];
    });
  const before = await place();
  expect(before.slice(0, 4)).toEqual(["none", "none", "none", "none"]);
  await page.getByRole("button", { name: "Switch" }).click();
  await settled(page);
  expect(await place()).toEqual(before);
  for (const point of (await ends(page.getByTestId("check-framed"))).flat()) {
    for (const number of point.split(",").map(Number)) {
      expect(number).toBeGreaterThan(5);
      expect(number).toBeLessThan(19);
    }
  }
});
