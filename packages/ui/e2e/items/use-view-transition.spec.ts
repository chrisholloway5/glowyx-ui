import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const path = "../items/use-view-transition.fixture";
/** So slow that it can be looked at. */
const slow = "::view-transition-group(*){animation-duration:60s}";
const still = fixture(path, slow);
const through = fixture(
  path,
  `:root{view-transition-name:none}::view-transition{pointer-events:none}${slow}`,
);
const quick = fixture(path, "::view-transition-group(*){animation-duration:80ms}");

const press = (page: Page, name: string) => page.getByRole("button", { name }).click();

/** The parts of the picture that move. */
const parts = (page: Page) =>
  page.evaluate(() => {
    const all = document
      .getAnimations()
      .map(({ effect }) => (effect as KeyframeEffect).pseudoElement ?? "")
      .filter((name) => name.includes("(photo)"));
    return [...new Set(all)].sort();
  });

const nameOf = (page: Page) =>
  page.getByTestId("picture").evaluate((element) => element.style.viewTransitionName);

test("lets one element grow out of another", { tag: "@engines" }, async ({ page }) => {
  await still(page);
  await press(page, "Swap");
  await expect
    .poll(() => parts(page))
    .toEqual([
      "::view-transition-group(photo)",
      "::view-transition-new(photo)",
      "::view-transition-old(photo)",
    ]);
  // It begins as large as the old one.
  const width = await page.evaluate(() =>
    Number.parseFloat(
      getComputedStyle(document.documentElement, "::view-transition-group(photo)").width,
    ),
  );
  expect(width).toBeGreaterThanOrEqual(40);
  expect(width).toBeLessThan(80);
  await expect(page.locator("output")).toHaveText("true 0");
  const hasType = await page.evaluate(
    () =>
      !("types" in ViewTransition.prototype) ||
      document.documentElement.matches(":active-view-transition-type(grow)"),
  );
  expect(hasType).toBe(true);
});

test("lets presses through with the CSS of the docs", { tag: "@engines" }, async ({ page }) => {
  await through(page);
  const box = await page.getByRole("button", { name: "Count" }).boundingBox();
  if (!box) throw new Error("The button isn't in the page.");
  await press(page, "Swap");
  await expect.poll(() => parts(page)).toContain("::view-transition-new(photo)");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator("output")).toHaveText("true 1");
});

test("ends, and leaves no name behind", { tag: "@engines" }, async ({ page }) => {
  await quick(page);
  await press(page, "Swap");
  await expect(page.locator("output")).toHaveText("finished false 0");
  await expect(page.getByTestId("picture")).toHaveCSS("width", "200px");
  expect(await nameOf(page)).toBe("");
});

test("waits for a change that takes its time", { tag: "@engines" }, async ({ page }) => {
  await still(page);
  await press(page, "Load");
  await expect.poll(() => parts(page)).toContain("::view-transition-new(photo)");
  await expect(page.getByTestId("picture")).toHaveCSS("width", "200px");
});

/** How wide the picture gets, which is as wide as it was on the page when the browser took its look. */
async function grown(page: Page) {
  await expect.poll(() => parts(page)).toContain("::view-transition-new(photo)");
  return page.evaluate(() => {
    for (const one of document.getAnimations()) one.currentTime = 59_990;
    return Number.parseFloat(
      getComputedStyle(document.documentElement, "::view-transition-group(photo)").width,
    );
  });
}

test("waits for what a router draws in its own time", { tag: "@engines" }, async ({ page }) => {
  await still(page);
  await press(page, "Route");
  expect(await grown(page)).toBeGreaterThan(190);
});

// React 19 draws such changes one by one, and each tenth time not in the order in which they were made.
test("waits for it whatever has been drawn before", { tag: "@engines" }, async ({ page }) => {
  const widths: number[] = [];
  for (let before = 0; before < 10; before += 1) {
    await still(page);
    for (let i = 0; i < before; i += 1) await press(page, "Draw");
    await press(page, "Fetch");
    widths.push(Math.round((await grown(page)) / 100));
  }
  expect(widths).toEqual(Array(10).fill(2));
});

test("takes a run that another one asks for", { tag: "@engines" }, async ({ page }) => {
  await quick(page);
  await press(page, "Nest");
  await expect(page.locator("output")).toHaveText("finished skipped false 0");
  await expect(page.getByTestId("picture")).toHaveCSS("width", "200px");
  expect(await nameOf(page)).toBe("");
});

test("takes two in one go, and an error", { tag: "@engines" }, async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await quick(page);
  await page.evaluate(() => {
    const button = document.querySelector("button");
    button?.click();
    button?.click();
  });
  await expect(page.locator("output")).toHaveText("skipped finished false 0");
  await expect(page.getByTestId("picture")).toHaveCSS("width", "40px");
  await press(page, "Break");
  await expect(page.locator("output")).toHaveText("skipped finished no such page false 0");
  expect(await nameOf(page)).toBe("");
  expect(errors).toEqual([]);
});
