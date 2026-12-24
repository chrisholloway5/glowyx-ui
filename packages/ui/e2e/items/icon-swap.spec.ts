import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/icon-swap.fixture");

const size = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((element) => {
    const { width, height } = element.getBoundingClientRect();
    return [width, height];
  });

const settled = (page: Page) =>
  page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await Promise.all(document.getAnimations().map(({ finished }) => finished));
  });

/** The icons that can be seen, by their names. */
const visible = (page: Page) =>
  page.getByTestId("swap").evaluate((root) =>
    Array.from(root.querySelectorAll("svg"))
      .filter((icon) => getComputedStyle(icon).visibility === "visible")
      .map((icon) => icon.dataset.testid),
  );

test("the box is as large as the largest icon, whichever shows, and also when none does", async ({
  page,
}) => {
  await open(page);
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  for (const name of ["small", "middle", "large", "nothing"]) {
    await page.getByRole("button", { name }).click();
    await settled(page);
    expect(await size(page, "swap"), name).toEqual([30, 30]);
    expect(await visible(page), name).toEqual(name === "nothing" ? [] : [name]);
  }
});

test("a quick double change ends on the last icon, and the first goes back from where it was", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  // Pressed from the page's own script, so that both changes fall into one movement.
  const opacity = await page.evaluate(async () => {
    const press = (name: string) =>
      Array.from(document.querySelectorAll("button"))
        .find(({ textContent }) => textContent === name)
        ?.click();
    const first = document.querySelector("[data-testid=small]")?.parentElement;
    if (!first) throw new Error("no icon");
    press("middle");
    await new Promise(requestAnimationFrame);
    for (const animation of document.getAnimations()) {
      animation.pause();
      animation.currentTime = 40;
    }
    const before = Number(getComputedStyle(first).opacity);
    press("large");
    await new Promise(requestAnimationFrame);
    for (const animation of document.getAnimations()) animation.play();
    return before;
  });
  expect(opacity).toBeGreaterThan(0);
  expect(opacity).toBeLessThan(1);
  await settled(page);
  expect(await visible(page)).toEqual(["large"]);
});

test("a Button sizes the icons until a size is asked for", async ({ page }) => {
  await open(page);
  expect(await size(page, "free")).toEqual([16, 16]);
  expect(await size(page, "box")).toEqual([24, 24]);
  expect(await size(page, "sized")).toEqual([24, 24]);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("changes at once", async ({ page }) => {
    await open(page);
    await page.getByRole("button", { name: "large" }).click();
    const moving = await page
      .getByTestId("swap")
      .evaluate((root) => root.getAnimations({ subtree: true }).length);
    expect(moving).toBe(0);
    expect(await visible(page)).toEqual(["large"]);
  });
});
