import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/media-player.fixture");

const film = (page: Page) => page.getByRole("region", { name: "Film" });
const time = (page: Page) =>
  film(page)
    .locator("video")
    .evaluate((video: HTMLVideoElement) => video.currentTime);
const ready = (page: Page) => expect(film(page)).toContainText("0:00 / 0:20");
const noFilm = (browserName: string) =>
  test.skip(
    browserName === "webkit" && process.platform === "linux",
    "it plays films only with what the system has for that",
  );
const barOf = async (page: Page) => {
  const box = await film(page).locator("[data-slot=media-seek-control]").boundingBox();
  if (!box) throw new Error("There is no seek bar.");
  return box;
};

test("plays, and the keys of the page work only inside", { tag: "@engines" }, async ({
  page,
  browserName,
}) => {
  noFilm(browserName);
  await open(page);
  await ready(page);
  await page.getByRole("button", { name: "Outside" }).focus();
  await page.keyboard.press("k");
  await expect(film(page).getByRole("button", { name: "Play" })).toBeVisible();

  await film(page).getByRole("button", { name: "Play" }).click();
  await expect.poll(() => time(page)).toBeGreaterThan(0.2);
  // The focus is on that button: Space presses it, once.
  await page.keyboard.press("Space");
  await expect(film(page).getByRole("button", { name: "Play" })).toBeVisible();
  await page.keyboard.press("l");
  await expect.poll(() => time(page)).toBeGreaterThan(10);
});

test("a drag goes to the place under the pointer", { tag: "@engines" }, async ({
  page,
  browserName,
}) => {
  noFilm(browserName);
  await open(page);
  await ready(page);
  const bar = await barOf(page);
  const middle = bar.y + bar.height / 2;
  // Beside the thumb: one that is held keeps its distance to the pointer.
  await page.mouse.move(bar.x + bar.width * 0.25, middle);
  await page.mouse.down();
  await page.mouse.move(bar.x + bar.width * 0.52, middle, { steps: 5 });
  await expect(film(page)).toContainText("0:10 / 0:20");
  await page.mouse.up();
  await expect.poll(() => time(page)).toBeCloseTo(10.4, 0);
});

test("right to left the bar runs the other way", async ({ page }) => {
  await open(page, { dir: "rtl" });
  await ready(page);
  const bar = await barOf(page);
  await page.mouse.click(bar.x + bar.width * 0.25, bar.y + bar.height / 2);
  await expect.poll(() => time(page)).toBeCloseTo(15, 0);
  // A tenth of something this short.
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => time(page)).toBeCloseTo(13, 0);
});

test("the bar goes while it plays and a movement brings it back", async ({ page }) => {
  await open(page);
  await ready(page);
  const bar = film(page).locator("[data-slot=media-controls]");
  const box = await film(page).locator("video").boundingBox();
  if (!box) throw new Error("There is no picture.");
  await page.mouse.click(box.x + 100, box.y + 60);
  await expect(bar).toHaveCSS("opacity", "0");
  await expect(film(page).locator("video")).toHaveCSS("cursor", "none");
  await page.mouse.move(box.x + 140, box.y + 60);
  await expect(bar).toHaveCSS("opacity", "1");
});

test("in full screen a tooltip is seen, and the button leaves", async ({ page }) => {
  await open(page);
  await ready(page);
  await film(page).getByRole("button", { name: "Full screen" }).click();
  await expect(film(page)).toHaveAttribute("data-fullscreen", "");
  await film(page).getByRole("button", { name: "Mute" }).hover();
  const tooltip = film(page).locator("[data-slot=tooltip-content]");
  await expect(tooltip).toContainText("Mute");
  await film(page).getByRole("button", { name: "Leave full screen" }).click();
  await expect(film(page)).not.toHaveAttribute("data-fullscreen", "");
});
