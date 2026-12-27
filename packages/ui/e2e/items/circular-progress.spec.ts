import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("circular-progress");

const ring = (page: Page, name: string) => page.getByRole("progressbar", { name });
/** The drawing's box, to whole px. */
const drawing = async (page: Page, name: string) => {
  const box = await ring(page, name).locator("[data-slot=circular-progress-ring]").boundingBox();
  return box && { x: box.x, width: Math.round(box.width), height: Math.round(box.height) };
};

test("the ring has the width it is given, whatever stands under it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Sizes");
  expect(await drawing(page, "Plain")).toMatchObject({ width: 40, height: 40 });
  expect(await drawing(page, "Wide")).toMatchObject({ width: 80, height: 80 });
  // Half as high, and half a line more for its round ends.
  expect(await drawing(page, "Half")).toMatchObject({ width: 96, height: 51 });
  const name = "A long name under a small ring";
  const labelled = await drawing(page, name);
  expect(labelled).toMatchObject({ width: 64, height: 64 });
  const box = await ring(page, name).boundingBox();
  const figure = await page.getByText("40%", { exact: true }).last().boundingBox();
  if (!labelled || !box || !figure) throw new Error("Something isn't drawn.");
  expect(box.width).toBeGreaterThan(64);
  const middle = labelled.x + 32;
  expect(Math.abs(box.x + box.width / 2 - middle)).toBeLessThan(1);
  expect(Math.abs(figure.x + figure.width / 2 - middle)).toBeLessThan(1);
});

/** The movements on the page, by name, or by what a transition changes. */
const moves = (page: Page) =>
  page.evaluate(() =>
    document
      .getAnimations()
      .map((each) =>
        each instanceof CSSAnimation
          ? each.animationName
          : (each as CSSTransition).transitionProperty,
      )
      .sort(),
  );
/** Presses the button, and tells what moves in the very next frame. */
const movedBy = async (page: Page) => {
  await page.evaluate(async () => {
    document.querySelector("button")?.click();
    await new Promise(requestAnimationFrame);
  });
  return moves(page);
};

test("the first number stands at once, and the next one is moved to", async ({ page }) => {
  await page.addInitScript(() => {
    // Slow enough for a busy machine to see it.
    const sheet = new CSSStyleSheet();
    sheet.replaceSync("[data-slot=circular-progress-indicator]{transition-duration:5s!important}");
    document.adoptedStyleSheets = [sheet];
  });
  await open(page, "Unknown");
  expect(await moves(page)).toEqual(["glowyx-circular-progress-slide", "glowyx-spin"]);
  expect(await movedBy(page)).toEqual([]);
  expect(await movedBy(page)).toContain("stroke-dasharray");
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("one of unknown length is still and dashed", async ({ page }) => {
    await open(page, "Unknown");
    expect(await moves(page)).toEqual([]);
    for (const line of await page.locator("[data-slot=circular-progress-indicator]").all()) {
      await expect(line).toHaveCSS("stroke-dasharray", /^6\.25(px)?$/);
    }
    expect(await movedBy(page)).toEqual([]);
    expect(await movedBy(page)).toEqual([]);
  });
});

test("the ring stays at its label beside something higher", async ({ page }) => {
  await open(page, "Beside");
  const drawn = await page.locator("[data-slot=circular-progress-ring]").boundingBox();
  const label = await page.locator("[data-slot=circular-progress-label]").boundingBox();
  if (!drawn || !label) throw new Error("not drawn");
  expect(label.y - drawn.y - drawn.height).toBeLessThan(20);
});
