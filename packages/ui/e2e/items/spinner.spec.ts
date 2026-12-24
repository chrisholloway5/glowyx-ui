import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/spinner.fixture");
const looks = ["arc", "track", "double", "spokes", "comet"];

/** How many boxes of a spinner turn, and how wide its drawing is, seen with the box held upright. */
const drawing = (page: Page, look: string) =>
  page.getByTestId(look).evaluate((spinner) => {
    const turning = spinner.getAnimations({ subtree: true });
    for (const animation of turning) {
      animation.pause();
      animation.currentTime = 0;
    }
    const icon = spinner.querySelector("[data-slot=spinner-icon]") as Element;
    return [turning.length, Math.round(icon.getBoundingClientRect().width)];
  });

test("every look fills its size and turns as a whole box", async ({ page }) => {
  await open(page);
  const seen = await Promise.all(looks.map((look) => drawing(page, look)));
  // The comet has no svg with a margin inside: its box is the ring itself.
  expect(seen).toEqual([
    [1, 40],
    [1, 40],
    [2, 40],
    [1, 40],
    [1, 33],
  ]);
  const own = await page.getByTestId("own-size").boundingBox();
  expect(own).toMatchObject({ width: 20, height: 20 });
});

test("in a Button, which sizes its icons, the drawing keeps the size asked for", async ({
  page,
}) => {
  await open(page);
  expect(await drawing(page, "in-button-arc")).toEqual([1, 12]);
  const arcs = page.getByTestId("in-button-double").locator("svg");
  await expect(arcs).toHaveCount(2);
  for (const arc of await arcs.all()) await expect(arc).toHaveCSS("width", "24px");
});

test("a delay hides the drawing and keeps its room and its text", async ({ page }) => {
  await open(page);
  const late = page.getByTestId("late");
  await expect(late.locator("svg")).toHaveCSS("visibility", "hidden");
  expect(await late.boundingBox()).toMatchObject({ width: 16, height: 16 });
  await expect(late).toMatchAriaSnapshot("- status: Loading");
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("no look turns", async ({ page }) => {
    await open(page);
    for (const look of looks) expect((await drawing(page, look))[0]).toBe(0);
  });
});

test.describe("in forced colours", () => {
  test.use({ contextOptions: { forcedColors: "active" } });

  test("the comet, which is all gradient, is still there", async ({ page }) => {
    await open(page);
    const icon = page.getByTestId("comet").locator("[data-slot=spinner-icon]");
    await expect(icon).toHaveCSS("background-image", /conic-gradient/);
  });
});
