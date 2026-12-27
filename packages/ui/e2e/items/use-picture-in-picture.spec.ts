import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-picture-in-picture");

// WebKit on Windows has no such window, and Playwright's Firefox ends with the small one.
test.skip(({ browserName }) => browserName !== "chromium", "only Chromium can do it in a test");

const film = (page: Page, name: string) => {
  const group = page.getByRole("group", { name });
  return {
    press: (button: string) => group.getByRole("button", { name: button }).click(),
    said: expect(group.locator("output")),
    ready: () =>
      expect
        .poll(() => group.locator("video").evaluate((video: HTMLVideoElement) => video.readyState))
        .toBeGreaterThan(1),
  };
};

test("puts a video in the small window, gives way to another, and takes it back with the component", async ({
  page,
}) => {
  await open(page, "Page");
  const [first, second] = [film(page, "First"), film(page, "Second")];
  await first.ready();
  await second.ready();
  await first.said.toHaveText("can, page,");
  await first.press("Enter");
  await first.said.toHaveText("can, small, true");
  await second.press("Toggle");
  await second.said.toHaveText("can, small,");
  await first.said.toHaveText("can, page, true");
  // Not its own, so it stays.
  await first.press("Leave");
  await second.said.toHaveText("can, small,");
  await second.press("Toggle");
  await second.said.toHaveText("can, page,");
  await second.press("Enter");
  await second.said.toHaveText("can, small, true");
  await page.getByRole("button", { name: "Away" }).click();
  await expect.poll(() => page.evaluate(() => document.pictureInPictureElement)).toBe(null);
});
