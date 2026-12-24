import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/chevron-toggle-icon.fixture");

/** Where the points of each chevron lie, in units of the icon's grid: its outer ends and its tip. */
const points = (icon: Locator) =>
  icon.evaluate((svg) => {
    const box = svg.getBoundingClientRect();
    const found = Array.from(svg.querySelectorAll("path"), (path) => {
      const matrix = path.getScreenCTM() ?? undefined;
      const numbers = Array.from({ length: 101 }, (_, step) => {
        const point = path
          .getPointAtLength((path.getTotalLength() * step) / 100)
          .matrixTransform(matrix);
        const grid = (px: number) => Math.round((px / box.width) * 24);
        return `${grid(point.x - box.left)},${grid(point.y - box.top)}`;
      });
      return numbers;
    });
    return found.flat();
  });

const settled = (page: Page) =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await Promise.all(document.getAnimations().map(({ finished }) => finished));
  });

const down = ["6,9", "12,15", "18,9"];
const up = ["6,15", "12,9", "18,15"];
const right = ["9,6", "15,12", "9,18"];
const left = ["15,6", "9,12", "15,18"];

test("an open parent leaves the chevron of a closed child as it is", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  expect(await points(page.getByTestId("parent"))).toEqual(expect.arrayContaining(right));
  await page.getByRole("button", { name: "Recipes" }).click();
  await expect(page.getByRole("button", { name: "Bread" })).toBeVisible();
  await settled(page);
  expect(await points(page.getByTestId("parent"))).toEqual(expect.arrayContaining(down));
  expect(await points(page.getByTestId("child"))).toEqual(expect.arrayContaining(right));
  await page.getByRole("button", { name: "Bread" }).click();
  await settled(page);
  expect(await points(page.getByTestId("child"))).toEqual(expect.arrayContaining(down));
});

test("every motion ends where it should, alone and as a pair", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const apart = ["12,4", "7,9", "17,9", "12,20", "7,15", "17,15"];
  const together = ["12,9", "7,4", "17,4", "12,15", "7,20", "17,20"];
  const sideways = ["4,12", "9,7", "9,17", "20,12", "15,7", "15,17"];
  const see = async (expected: Record<string, string[]>) => {
    for (const [id, ends] of Object.entries(expected)) {
      expect(await points(page.getByTestId(id)), id).toEqual(expect.arrayContaining(ends));
    }
  };
  await see({ flip: down, turn: down, quarter: right });
  await see({ "flip-pair": apart, "turn-pair": apart, "quarter-pair": sideways });
  await page.getByRole("button", { name: "Switch" }).click();
  await settled(page);
  await see({ flip: up, turn: up, quarter: down });
  await see({ "flip-pair": together, "turn-pair": together, "quarter-pair": apart });
});

test("the two halves of a bending chevron stay joined at the point", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  // At twice the size, on the way, and pressed from the page's own script, so that nothing comes between.
  const gaps = await page.getByTestId("flip-pair").evaluate(async (svg) => {
    document.documentElement.style.fontSize = "200%";
    const button = Array.from(document.querySelectorAll("button")).find(
      ({ textContent }) => textContent === "Switch",
    );
    button?.click();
    await new Promise(requestAnimationFrame);
    const animations = document.getAnimations();
    const seen: number[] = [];
    for (const time of [0, 40, 80, 160]) {
      for (const animation of animations) {
        animation.pause();
        animation.currentTime = time;
      }
      const tips = Array.from(svg.querySelectorAll("path"), (path) =>
        path.getPointAtLength(0).matrixTransform(path.getScreenCTM() ?? undefined),
      );
      for (const [a, b] of [tips.slice(0, 2), tips.slice(2)]) {
        if (!a || !b) throw new Error("a chevron without two halves");
        seen.push(Math.hypot(a.x - b.x, a.y - b.y));
      }
    }
    return seen;
  });
  expect(gaps).toHaveLength(8);
  expect(Math.max(...gaps)).toBeLessThan(0.05);
});

test("a quarter turn starts from the left in right-to-left text", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, { dir: "rtl" });
  expect(await points(page.getByTestId("quarter"))).toEqual(expect.arrayContaining(left));
  await page.getByRole("button", { name: "Switch" }).click();
  await settled(page);
  expect(await points(page.getByTestId("quarter"))).toEqual(expect.arrayContaining(down));
});
