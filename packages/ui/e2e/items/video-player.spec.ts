import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/video-player.fixture");

const film = (page: Page, name = "Film") => page.getByRole("region", { name });
const time = (player: Locator) =>
  player.locator("video").evaluate((video: HTMLVideoElement) => video.currentTime);
const ready = (page: Page) => expect(film(page)).toContainText("0:00 / 1:00");
const bar = (player: Locator) => player.locator("[data-slot=media-controls]");
/** Counts from now on how often it is paused. */
const countPauses = (player: Locator) =>
  player.locator("video").evaluate((video: HTMLVideoElement) => {
    video.dataset.pauses = "0";
    video.addEventListener("pause", () => {
      video.dataset.pauses = String(Number(video.dataset.pauses) + 1);
    });
  });
const pauses = (player: Locator) => player.locator("video").getAttribute("data-pauses");

test("the box has its ratio before anything is loaded", async ({ page }) => {
  await open(page);
  const tall = await film(page, "Tall").boundingBox();
  expect((tall?.width ?? 0) / (tall?.height ?? 1)).toBeCloseTo(9 / 16, 2);
  const wide = await film(page).boundingBox();
  expect((wide?.width ?? 0) / (wide?.height ?? 1)).toBeCloseTo(16 / 9, 2);
});

test("a press on the large sign plays, and two presses fill the screen without a pause", async ({
  page,
}) => {
  await open(page);
  await ready(page);
  await film(page).click({ position: { x: 300, y: 165 } });
  await expect.poll(() => time(film(page))).toBeGreaterThan(0.1);
  await countPauses(film(page));
  await film(page).dblclick({ position: { x: 300, y: 100 } });
  await expect(film(page)).toHaveAttribute("data-fullscreen", "");
  // The film fills the screen, whatever its ratio.
  const box = await film(page).locator("video").boundingBox();
  expect(box?.height).toBe(await page.evaluate(() => window.innerHeight));
  expect(await pauses(film(page))).toBe("0");
  await expect(film(page)).toHaveAttribute("data-playing", "");
});

test("Tab brings the hidden bar back, and it stays while the focus is in it", async ({ page }) => {
  await open(page);
  await ready(page);
  await film(page).click({ position: { x: 100, y: 60 } });
  await expect(bar(film(page))).toHaveCSS("opacity", "0");
  await page.getByRole("button", { name: "Before" }).focus();
  await page.keyboard.press("Tab");
  await expect(film(page).getByRole("slider", { name: "Seek" })).toBeFocused();
  await expect(bar(film(page))).toHaveCSS("opacity", "1");
  // Longer than the time after which it goes.
  const from = await time(film(page));
  await expect.poll(() => time(film(page))).toBeGreaterThan(from + 3.5);
  await expect(bar(film(page))).toHaveCSS("opacity", "1");
});

test("at 280px play, the seek bar and full screen are left, and nothing is wider", async ({
  page,
}) => {
  await page.setViewportSize({ width: 280, height: 700 });
  await open(page);
  await expect(film(page).getByRole("button", { name: "Play" })).toBeVisible();
  await expect(film(page).getByRole("slider", { name: "Seek" })).toBeVisible();
  await expect(film(page).getByRole("button", { name: "Full screen" })).toBeVisible();
  await expect(film(page).getByRole("button", { name: "Mute" })).toBeHidden();
  await expect(film(page).getByRole("button", { name: "Settings" })).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(280);
  // With a little more room captions and speed are in one menu.
  await page.setViewportSize({ width: 400, height: 700 });
  await expect(film(page).getByRole("button", { name: "Captions" })).toBeHidden();
  await film(page).getByRole("button", { name: "Settings" }).click();
  await expect(film(page).getByRole("menuitem", { name: /Captions/ })).toBeVisible();
  await expect(film(page).getByRole("menuitem", { name: /Speed/ })).toBeVisible();
});

test("at the end the way on takes the place of the bar", async ({ page }) => {
  await open(page);
  const player = film(page, "Short");
  await player.getByRole("button", { name: "Play" }).click();
  await expect(player.getByRole("link", { name: "What comes next" })).toBeVisible();
  await expect(player.getByRole("slider", { name: "Seek" })).toBeHidden();
  await expect(player).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(player.getByRole("link", { name: "What comes next" })).toBeFocused();
  await player.getByRole("button", { name: "Play again" }).click();
  await expect(player.getByRole("link", { name: "What comes next" })).toBeHidden();
});

test("on paper there is the poster alone", async ({ page }) => {
  await open(page);
  await ready(page);
  await film(page).getByRole("button", { name: "Play" }).click();
  await expect(film(page).locator("[data-slot=image]")).toBeHidden();
  await page.emulateMedia({ media: "print" });
  await expect(film(page).locator("[data-slot=image]")).toBeVisible();
  await expect(bar(film(page))).toBeHidden();
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("a tap calls the bar and doesn't pause, two at a side go 10 seconds", async ({ page }) => {
    await open(page);
    await ready(page);
    const box = await film(page).boundingBox();
    if (!box) throw new Error("There is no player.");
    const tap = (x: number) => page.touchscreen.tap(box.x + x, box.y + 60);
    await tap(300);
    await expect(film(page)).toHaveAttribute("data-playing", "");
    await countPauses(film(page));
    await expect(bar(film(page))).toHaveCSS("opacity", "0");
    await tap(300);
    await expect(bar(film(page))).toHaveCSS("opacity", "1");
    expect(await pauses(film(page))).toBe("0");
    const from = await time(film(page));
    await tap(box.width - 30);
    await tap(box.width - 30);
    await expect.poll(() => time(film(page))).toBeGreaterThanOrEqual(from + 10);
    expect(await pauses(film(page))).toBe("0");
  });
});
