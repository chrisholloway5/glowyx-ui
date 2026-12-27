import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const everywhere = { tag: "@engines" };
const { open } = itemPage("sunburst-chart");

const middle = (page: Page) => page.locator("[data-slot=sunburst-chart-middle-name]");
const here = (page: Page) => page.locator("[data-slot=sunburst-chart-here]");
const slider = (page: Page) => page.getByRole("slider");

/** A point of the plot: an angle, clockwise from the top, and how far from the middle it is, from 0 to 1. */
async function at(page: Page, angle: number, away: number) {
  const box = await page.locator("[data-slot=sunburst-chart-plot]").boundingBox();
  if (!box) throw new Error("There is no plot.");
  const way = (angle * Math.PI) / 180;
  const radius = (box.width / 2) * away;
  return {
    x: box.x + box.width / 2 + radius * Math.sin(way),
    y: box.y + box.height / 2 - radius * Math.cos(way),
  };
}

test(
  "a pointer reads a slice, opens it, and goes back over the middle",
  everywhere,
  async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 800 });
    await open(page, "Spending");
    await expect(middle(page)).toHaveText("Year");
    const home = await at(page, 60, 0.42);
    await page.mouse.move(home.x, home.y);
    await expect(middle(page)).toHaveText("Home");
    const rent = await at(page, 60, 0.62);
    await page.mouse.move(rent.x, rent.y);
    await expect(middle(page)).toHaveText("Rent");

    await page.mouse.click(home.x, home.y);
    await expect(here(page)).toHaveText("Home");
    await expect(middle(page)).toHaveText("Home");
    // Where food was there is a part of the home now.
    const bills = await at(page, 310, 0.5);
    await page.mouse.move(bills.x, bills.y);
    await expect(middle(page)).toHaveText("Bills");

    const centre = await at(page, 0, 0);
    await page.mouse.click(centre.x, centre.y);
    await expect(here(page)).toHaveText("Year");
  },
);

test("the keys go round and outwards, open and come back", everywhere, async ({ page }) => {
  await open(page, "Spending");
  await slider(page).focus();
  await expect(slider(page)).toHaveAttribute("aria-valuetext", /^Home: 137,/);
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowRight");
  await expect(slider(page)).toHaveAttribute("aria-valuetext", /^Home, Bills: 22,/);
  await page.keyboard.press("Enter");
  await expect(here(page)).toHaveText("Bills");
  await expect(slider(page)).toHaveAttribute("aria-valuetext", /^Power: 11,/);
  await page.keyboard.press("Backspace");
  await expect(slider(page)).toHaveAttribute("aria-valuetext", /^Bills: 22,/);
  await expect(slider(page)).toBeFocused();
  // Once more than there are levels: some browsers go back a page with it.
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await expect(slider(page)).toHaveAttribute("aria-valuetext", /^Home: 137,/);
});

test("a key goes up from the path too, and the focus stays on it", everywhere, async ({ page }) => {
  await open(page, "Spending");
  await slider(page).focus();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Home", exact: true }).focus();
  // Once more than there are levels. From a lost focus the last one would leave the page in some browsers.
  for (const name of ["Home", "Year", "Year"]) {
    await page.keyboard.press("Backspace");
    await expect(here(page)).toHaveText(name);
    await expect(here(page)).toBeFocused();
  }
});

for (const { width, dir, scene } of [
  { width: 800, dir: "ltr", scene: "Spending" },
  { width: 800, dir: "rtl", scene: "Around" },
  { width: 340, dir: "ltr", scene: "Around" },
  { width: 340, dir: "rtl", scene: "Spending" },
] as const) {
  test(
    `each name lies inside its slice, the right way up: ${scene} at ${width}px, ${dir}`,
    everywhere,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, scene, { dir });
      const names = await page.evaluate(() => {
        const svg = document.querySelector<SVGSVGElement>("[data-slot=sunburst-chart-drawing]");
        const slices = Array.from(
          document.querySelectorAll<SVGPathElement>("[data-slot=sunburst-chart-slice]"),
        );
        const plot = svg?.getBoundingClientRect();
        if (!svg || !plot) return [];
        return Array.from(
          document.querySelectorAll<HTMLElement>("[data-slot=sunburst-chart-name]"),
          (name) => {
            const box = name.getBoundingClientRect();
            const turn = Number.parseFloat(getComputedStyle(name).rotate) || 0;
            const [w, h] = [name.clientWidth, name.clientHeight];
            const angle = (turn * Math.PI) / 180;
            /** In the units of the drawing. */
            const point = (i: number, j: number) => {
              const [dx, dy] = [(i * w) / 2, (j * h) / 2];
              const own = svg.createSVGPoint();
              const x = (box.left + box.right) / 2 + dx * Math.cos(angle) - dy * Math.sin(angle);
              const y = (box.top + box.bottom) / 2 + dx * Math.sin(angle) + dy * Math.cos(angle);
              own.x = ((x - plot.left) / plot.width) * 100 - 50;
              own.y = ((y - plot.top) / plot.height) * 100 - 50;
              return own;
            };
            const slice = slices.find((path) => path.isPointInFill(point(0, 0)));
            const corners = [point(-1, -1), point(1, -1), point(1, 1), point(-1, 1)];
            return {
              text: name.textContent,
              shown: w > 0,
              whole: name.scrollWidth <= w,
              turn,
              inside: corners.every((corner) => slice?.isPointInFill(corner)),
            };
          },
        );
      });
      const shown = names.filter((name) => name.shown);
      expect(shown.length).toBeGreaterThan(3);
      for (const { text, whole, turn, inside } of shown) {
        expect(whole, `${text} is whole`).toBe(true);
        expect(inside, `${text} is inside`).toBe(true);
        expect(Math.abs(turn), text ?? "").toBeLessThanOrEqual(90);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    },
  );
}

test("a narrow chart leaves names out", everywhere, async ({ page }) => {
  const count = () =>
    page
      .locator("[data-slot=sunburst-chart-name]")
      .evaluateAll((all) => all.filter((name) => name.clientWidth > 0).length);
  await page.setViewportSize({ width: 800, height: 900 });
  await open(page, "Spending");
  const wide = await count();
  await page.setViewportSize({ width: 260, height: 900 });
  expect(await count()).toBeLessThan(wide);
});

/** The outline of the first slice in each frame, from a press on it until nothing has changed for a while. */
const watch = (page: Page) =>
  page.evaluate(async () => {
    const own = () =>
      Array.from(
        document.querySelectorAll("[data-slot=sunburst-chart-slice]"),
        (path) => path.getAttribute("d") ?? "",
      ).join();
    const input = document.querySelector<HTMLInputElement>("[data-slot=sunburst-chart-cursor]");
    const seen = [own()];
    input?.focus();
    input?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    const end = performance.now() + 700;
    while (performance.now() < end) {
      await new Promise((done) => requestAnimationFrame(done));
      const now = own();
      if (now !== seen[seen.length - 1]) seen.push(now);
    }
    return { steps: seen.length, broken: seen.some((path) => /NaN|Infinity/.test(path)) };
  });

test("an opened branch spreads over the circle", everywhere, async ({ page }) => {
  await open(page, "Moving");
  const { steps, broken } = await watch(page);
  expect(steps).toBeGreaterThan(4);
  expect(broken).toBe(false);
  await expect(here(page)).toHaveText("Home");
});

test("with reduced motion it is there at once", everywhere, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Moving");
  expect((await watch(page)).steps).toBe(2);
});

test.describe("by touch", () => {
  test.use({ hasTouch: true });
  test("the first tap reads a slice and the second opens it", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await open(page, "Spending");
    const home = await at(page, 60, 0.42);
    await page.touchscreen.tap(home.x, home.y);
    await expect(middle(page)).toHaveText("Home");
    await expect(here(page)).toHaveText("Year");
    await expect(page.getByRole("button", { name: "Open Home" })).toBeVisible();
    await page.touchscreen.tap(home.x, home.y);
    await expect(here(page)).toHaveText("Home");
  });
});
