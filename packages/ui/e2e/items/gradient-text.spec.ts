import { expect, test } from "@playwright/test";
import {
  animations,
  expectGoesOnFromPause,
  itemPage,
  linesOf,
  picture,
  states,
  testEffectPage,
} from "./page.js";

const { open } = itemPage("gradient-text");
testEffectPage("gradient-text", open, { scene: "Headline", continuous: true });

test("Gradient Text takes duration seconds for one pass", { tag: "@engines" }, async ({ page }) => {
  const root = await open(page, "Headline");
  await expect.poll(() => states(root)).toEqual(["running"]);
  expect((await animations(root)).map((animation) => animation.seconds)).toEqual([8]);
});

test("paused holds the frame Gradient Text is on, and it goes on from there", {
  tag: "@engines",
}, async ({ page }) => {
  await expectGoesOnFromPause(page, await open(page, "Headline"));
});

test("Gradient Text paints the whole of a slanted word and moves nothing beside it", {
  tag: "@engines",
}, async ({ page }) => {
  const measure = async (scene: "Slanted" | "Solid") => {
    await open(page, scene);
    await page.addStyleTag({ content: "body{background:white}" });
    const line = page.getByTestId(scene.toLowerCase());
    await line.scrollIntoViewIfNeeded();
    const rect = await line.boundingBox();
    if (!rect) throw new Error("No box");
    const { at, width, height } = await picture(page, { ...rect, x: 0, width: 400 });
    const inked = Array.from({ length: width }, (_, x) => x).filter((x) =>
      Array.from({ length: height }, (_, y) => at(x, y)[0] ?? 255).some((red) => red < 128),
    );
    const after = await line.locator("i").evaluate((el) => el.getBoundingClientRect().x);
    return { from: inked[0], to: inked.at(-1), after };
  };
  const slanted = await measure("Slanted");
  const solid = await measure("Solid");
  expect(slanted.after).toBe(solid.after);
  expect(Math.abs((slanted.from ?? Number.NaN) - (solid.from ?? 0))).toBeLessThanOrEqual(1);
  expect(Math.abs((slanted.to ?? Number.NaN) - (solid.to ?? 0))).toBeLessThanOrEqual(1);
});

test("Gradient Text stays on one line in a box that is as wide as its words", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Fitted");
  expect(await linesOf(page.locator("[data-glowyx-gradient-text]"))).toEqual([1, 1, 1, 1]);
});

// Browsers leave backgrounds out of a printed page, and on screen these words are nothing else.
test("Gradient Text prints in the colour of its heading", { tag: "@engines" }, async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  const root = await open(page, "Headline");
  const [image, color, heading] = await root.evaluate((el) => {
    const own = getComputedStyle(el);
    return [own.backgroundImage, own.color, getComputedStyle(el.parentElement ?? el).color];
  });
  expect(image).toBe("none");
  expect(color).toBe(heading);
});
