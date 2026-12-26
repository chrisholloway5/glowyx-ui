import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("pause-motion");

/** The animations without an end that run now. */
const running = (page: Page) =>
  page.evaluate(
    () =>
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.playState === "running" &&
            animation.effect?.getComputedTiming().iterations === Number.POSITIVE_INFINITY,
        ).length,
  );

/** What the canvas of Particles shows, twice with frames between: the same picture means it stands. */
const canvasStands = (page: Page) =>
  page.evaluate(async () => {
    const canvas = document.querySelector("canvas");
    if (!canvas) throw new Error("There is no canvas");
    const before = canvas.toDataURL();
    for (let i = 0; i < 12; i++) await new Promise((done) => requestAnimationFrame(done));
    return canvas.toDataURL() === before;
  });

test("one press stops all that loops, and a second lets it go on", async ({ page }) => {
  await open(page, "Page");
  await expect.poll(() => running(page)).toBeGreaterThan(5);
  await expect.poll(() => canvasStands(page)).toBe(false);

  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect.poll(() => running(page)).toBe(0);
  await expect.poll(() => canvasStands(page)).toBe(true);

  await page.getByRole("button", { name: "Resume motion" }).click();
  await expect.poll(() => running(page)).toBeGreaterThan(5);
  await expect.poll(() => canvasStands(page)).toBe(false);
});

test("the button keeps its width and the focus when its words change", async ({ page }) => {
  await open(page, "Page");
  const button = page.getByRole("button");
  const before = await button.boundingBox();
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAccessibleName("Resume motion");
  await expect(button).toBeFocused();
  expect((await button.boundingBox())?.width).toBe(before?.width);
});

test("a remembered pause holds at the next visit", async ({ page }) => {
  await open(page, "Remembered");
  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("e2e-motion")))
    .toContain("true");
  await open(page, "Remembered");
  await expect(page.getByRole("button", { name: "Resume motion" })).toBeVisible();
  expect(await running(page)).toBe(0);
});

test("nothing is there to press with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Page");
  await expect(page.getByRole("button")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.getByRole("button")).toHaveCount(1);
});
