import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/layout-toggle-icons.fixture");

/** Switches the icons, and goes to the end of everything that starts. */
const flip = (page: Page) =>
  page.evaluate(async () => {
    document.querySelector("button")?.click();
    await new Promise(requestAnimationFrame);
    for (const animation of document.getAnimations()) animation.finish();
  });

/** Where the middle of a part is on the grid of 24, seen on the screen. */
const middle = (page: Page, id: string, part: string) =>
  page.getByTestId(id).evaluate((svg, part) => {
    const box = svg.getBoundingClientRect();
    const line = svg.querySelector(`[data-slot=${part}]`) as SVGGraphicsElement;
    const at = line.getBoundingClientRect();
    const grid = (from: number, size: number, start: number) =>
      Math.round(((from + size / 2 - start) / box.width) * 240) / 10;
    return [grid(at.x, at.width, box.x), grid(at.y, at.height, box.y)];
  }, part);

for (const dir of ["ltr", "rtl"] as const) {
  test(`the panel is at the start or the end of a page that runs ${dir}`, {
    tag: "@engines",
  }, async ({ page }) => {
    await open(page, { dir });
    const edge = "sidebar-toggle-icon-edge";
    const [near, far] = dir === "ltr" ? [6.5, 17.5] : [17.5, 6.5];
    expect(await middle(page, "start", edge)).toEqual([near, 12]);
    expect(await middle(page, "end", edge)).toEqual([far, 12]);
    expect(await middle(page, "bottom", edge)).toEqual([12, 16.5]);
    await flip(page);
    const [open_, across] = dir === "ltr" ? [10, 14] : [14, 10];
    expect(await middle(page, "start", edge)).toEqual([open_, 12]);
    expect(await middle(page, "end", edge)).toEqual([across, 12]);
    expect(await middle(page, "bottom", edge)).toEqual([12, 13]);
  });
}

test("each corner goes to the place across from it", async ({ page }) => {
  await open(page);
  const corner = "fullscreen-toggle-icon-corner";
  expect(await middle(page, "corners", corner)).toEqual([5.5, 5.5]);
  await flip(page);
  expect(await middle(page, "corners", corner)).toEqual([18.5, 18.5]);
});

test("the lines are as thick in one state as in the other", async ({ page }) => {
  await open(page);
  const widths = () =>
    page.locator("#icons").evaluate((icons) =>
      [...icons.querySelectorAll<SVGGraphicsElement>("path,rect")]
        .filter((line) => getComputedStyle(line).stroke !== "none")
        .map((line) => {
          const { a, b, c, d } = line.getScreenCTM() as DOMMatrix;
          const thick = Number.parseFloat(getComputedStyle(line).strokeWidth);
          return [Math.hypot(a, b) * thick, Math.hypot(c, d) * thick].map(Math.round);
        }),
    );
  const same = (lines: number[][]) => lines.map(() => [8, 8]);
  const off = await widths();
  expect(off.length).toBeGreaterThan(25);
  expect(off).toEqual(same(off));
  await flip(page);
  const on = await widths();
  expect(on).toEqual(same(on));
});

test("the list has three rows and nothing of the grid", async ({ page }) => {
  await open(page);
  const seen = () =>
    page
      .getByTestId("view")
      .evaluate(
        (svg) =>
          [...svg.querySelectorAll("path")].filter((line) =>
            line.checkVisibility({ opacityProperty: true }),
          ).length,
      );
  // Two lines for the upper half, and one for the lower, whose other row is the same as one above.
  expect(await seen()).toBe(3);
  await flip(page);
  expect(await seen()).toBe(6);
});

test("follows aria-expanded of the button around it", async ({ page }) => {
  await open(page);
  const panel = page.getByTestId("follows").locator("[data-slot=sidebar-toggle-icon-panel]");
  await expect(panel).toHaveCSS("opacity", "0");
  await page.getByRole("button", { name: "Sidebar" }).click();
  await expect(panel).toHaveCSS("opacity", "1");
});
