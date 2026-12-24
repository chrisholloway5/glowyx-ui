import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

/** A page whose colours fade when they change, and which has a transition between pages of its own. */
const open = fixture(
  "../items/use-theme-reveal.fixture",
  "body{background:white;transition:background 9s}.dark body{background:black}" +
    "::view-transition-new(root){animation-duration:3s}",
);

/** What moves on the pictures of the page, and between which shapes. */
const running = (page: Page) =>
  page.evaluate(() =>
    document.getAnimations().map(({ effect }) => {
      const { pseudoElement } = effect as KeyframeEffect;
      return [pseudoElement, ...(effect as KeyframeEffect).getKeyframes().map((at) => at.clipPath)];
    }),
  );
const isDark = (page: Page) =>
  page.evaluate(() => document.documentElement.classList.contains("dark"));
const background = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const added = (page: Page) =>
  page.evaluate(
    () =>
      [...document.querySelectorAll("style")].filter((style) =>
        style.textContent?.includes("glowyx-use-theme-reveal "),
      ).length,
  );

test.use({ viewport: { width: 800, height: 600 } });

test("opens one circle over the whole page from the button that was pressed", async ({ page }) => {
  await open(page);
  await page.mouse.click(120, 220);
  // From 120, 220 to the corner at 800, 600. The header, which has a name of its own, isn't apart.
  await expect
    .poll(() => running(page))
    .toEqual([
      ["::view-transition-new(root)", "circle(0px at 120px 220px)", "circle(779px at 120px 220px)"],
    ]);
  expect(await isDark(page)).toBe(true);
  // The new page isn't still fading behind its own picture.
  expect(await background(page)).toBe("rgb(0, 0, 0)");
});

test("a second press during a run ends it, reaches its button and wins", async ({ page }) => {
  await open(page);
  await page.mouse.click(120, 220);
  await expect.poll(() => running(page)).toHaveLength(1);
  await page.mouse.click(320, 220);
  await expect.poll(() => added(page)).toBe(0);
  expect(await isDark(page)).toBe(false);
  expect(await background(page)).toBe("rgb(255, 255, 255)");
  expect(await running(page)).toEqual([]);
});

test("changes the theme and leaves nothing behind", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Quick" }).click();
  await expect.poll(() => isDark(page)).toBe(true);
  await expect.poll(() => added(page)).toBe(0);
  expect(await background(page)).toBe("rgb(0, 0, 0)");
});

test("an error in the change is reported once, and the run ends", { tag: "@engines" }, async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", ({ message }) => errors.push(message));
  await open(page);
  await page.getByRole("button", { name: "Broken" }).click();
  await expect.poll(() => errors).toEqual(["no such theme"]);
  await expect.poll(() => added(page)).toBe(0);
});
