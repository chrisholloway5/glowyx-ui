import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/media-player-options.fixture");

const film = (page: Page) => page.getByRole("region", { name: "Film" });
const cue = (page: Page) => film(page).locator("[data-slot=media-captions-cue]");
const modes = (page: Page) =>
  film(page)
    .locator("video")
    .evaluate((video: HTMLVideoElement) => Array.from(video.textTracks, ({ mode }) => mode));
const start = async (page: Page) => {
  await film(page).getByRole("button", { name: "Play" }).click();
  await expect(cue(page)).toBeVisible();
};

test("draws the browser's own cues, and runs nothing in them", { tag: "@engines" }, async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === "webkit" && process.platform === "linux",
    "it plays films only with what the system has for that",
  );
  await open(page);
  await start(page);
  await expect(cue(page)).toHaveText(/^Mara: Is that the bell\?\s*$/);
  await expect(cue(page).locator("i")).toHaveText("the bell");
  await expect(cue(page).locator("img")).toHaveCount(0);
  // The browser draws none of its own beside them.
  expect(await modes(page)).toEqual(["hidden", "disabled"]);
});

test("the captions stand above the bar, and lower without it", async ({ page }) => {
  await open(page);
  await start(page);
  const bottom = async () => {
    const box = await cue(page).boundingBox();
    return box ? box.y + box.height : 0;
  };
  const seek = await film(page).locator("[data-slot=media-seek]").boundingBox();
  await expect.poll(bottom).toBeLessThanOrEqual(seek?.y ?? 0);
  const above = await bottom();
  const picture = await film(page).locator("video").boundingBox();
  await page.mouse.click((picture?.x ?? 0) + 60, (picture?.y ?? 0) + 60);
  await film(page)
    .locator("video")
    .click({ position: { x: 60, y: 60 } });
  await expect(film(page)).toHaveAttribute("data-controls", "hidden");
  await expect.poll(bottom).toBeGreaterThan(above + 40);
});

test("the menu of languages opens in full screen", async ({ page }) => {
  await open(page);
  await start(page);
  await film(page).getByRole("button", { name: "Full screen" }).click();
  await expect(film(page)).toHaveAttribute("data-fullscreen", "");
  await film(page).getByRole("button", { name: "Captions" }).click();
  const german = film(page).getByRole("menuitemradio", { name: "Deutsch" });
  await expect(german).toBeInViewport({ ratio: 1 });
  await german.click();
  await expect(cue(page)).toHaveText("Ist das die Glocke?");
});

test("a speed is written the same way in a page from right to left", async ({ page }) => {
  await open(page);
  await page.evaluate(() => document.documentElement.setAttribute("dir", "rtl"));
  await film(page).getByRole("button", { name: "Settings" }).click();
  const now = film(page).getByRole("menuitem", { name: /Speed/ }).getByText("1×");
  const sides = await now.evaluate((element) => {
    const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode() as Text;
    return [0, 1].map((at) => {
      const range = document.createRange();
      range.setStart(text, at);
      range.setEnd(text, at + 1);
      return range.getBoundingClientRect().left;
    });
  });
  expect(sides[0]).toBeLessThan(sides[1] as number);
});

test("the keyboard goes into the captions of the settings and back to the button", async ({
  page,
}) => {
  await open(page);
  await start(page);
  const settings = film(page).getByRole("button", { name: "Settings" });
  await settings.focus();
  await page.keyboard.press("Enter");
  await expect(film(page).getByRole("menuitem", { name: /Speed/ })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await expect(film(page).getByRole("menuitemradio", { name: "Off" })).toBeFocused();
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(film(page).locator("[data-slot=media-captions]")).toHaveAttribute(
    "data-backdrop",
    "solid",
  );
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Escape");
  await expect(settings).toBeFocused();
});
