import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-play-in-view.fixture", "body{margin:0}");

const paused = (page: Page) =>
  page.locator("video").evaluate((video: HTMLVideoElement) => video.paused);
const scroll = (page: Page, top: number) => page.evaluate((top) => scrollTo(0, top), top);
const resting = (page: Page) => page.getByRole("status");

/** Playwright's WebKit plays nothing on Windows, and on Linux only with what the system has for that. */
const isMute = (name: string) => name === "webkit" && process.platform !== "darwin";
test.skip(({ browserName }) => isMute(browserName), "this browser plays no films here");

test("plays in view, and stops out of it", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  expect(await paused(page)).toBe(true);
  await scroll(page, 1400);
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  expect(await paused(page)).toBe(false);
  await scroll(page, 0);
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  await expect(resting(page)).toHaveText("none");
  // There and back faster than the browser tells of it.
  for (const top of [1400, 0, 1400, 0, 1400]) {
    await scroll(page, top);
    await page.evaluate(() => new Promise(requestAnimationFrame));
  }
  await expect.poll(() => paused(page)).toBe(false);
  await expect(resting(page)).toHaveText("none");
});

test("a pause of the browser's own controls holds, and so does a play", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await scroll(page, 1400);
  await expect.poll(() => paused(page)).toBe(false);
  // As the controls do it: the page hears of it only through the event.
  await page.locator("video").evaluate((video: HTMLVideoElement) => video.pause());
  await expect(resting(page)).toHaveText("person");
  await scroll(page, 0);
  await page.waitForTimeout(100);
  await scroll(page, 1400);
  await page.waitForTimeout(200);
  expect(await paused(page)).toBe(true);
  await page.locator("video").evaluate((video: HTMLVideoElement) => video.play());
  await scroll(page, 0);
  await expect.poll(() => paused(page)).toBe(true);
  await scroll(page, 1400);
  await expect.poll(() => paused(page)).toBe(false);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("waits for a press", { tag: "@engines" }, async ({ page }) => {
    await open(page);
    await scroll(page, 1400);
    await expect(resting(page)).toHaveText("motion");
    expect(await paused(page)).toBe(true);
    await page.getByRole("button", { name: "Play" }).click();
    await expect.poll(() => paused(page)).toBe(false);
  });
});
