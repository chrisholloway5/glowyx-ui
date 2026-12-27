import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-screen-share");

test.skip(({ browserName }) => browserName !== "chromium", "only Chromium lets a page go on");

// A server has no screen, and a browser there refuses. So the page gets one that it draws itself.
test.beforeEach(({ page }) =>
  page.addInitScript(() => {
    navigator.mediaDevices.getDisplayMedia = async () => {
      const screen = Object.assign(document.createElement("canvas"), { width: 320, height: 180 });
      const pen = screen.getContext("2d");
      let drawn = 0;
      setInterval(() => {
        if (!pen) return;
        pen.fillStyle = drawn++ % 2 ? "black" : "white";
        pen.fillRect(0, 0, 320, 180);
      }, 50);
      return screen.captureStream();
    };
  }),
);

async function share(page: Page) {
  await open(page, "Call");
  await page.getByRole("button", { name: "Share" }).click();
  await expect(page.getByRole("status")).toHaveText("sharing");
  return page.locator("video").evaluateHandle((film: HTMLVideoElement) => {
    const [track] = (film.srcObject as MediaStream).getVideoTracks();
    if (!track) throw new Error("The stream has no picture.");
    return track;
  });
}

test("shows the screen, and lets go of it with stop()", async ({ page }) => {
  const track = await share(page);
  await expect
    .poll(() => page.locator("video").evaluate((film: HTMLVideoElement) => film.videoWidth))
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByRole("status")).toHaveText("idle");
  await expect(page.getByTestId("ends")).toHaveText("0");
  expect(await track.evaluate(({ readyState }) => readyState)).toBe("ended");
});

test("puts its button back when the browser ends it, and leaves the focus there", async ({
  page,
}) => {
  const track = await share(page);
  // No test reaches the browser's own bar.
  await track.evaluate((shared) => shared.dispatchEvent(new Event("ended")));
  await expect(page.getByRole("status")).toHaveText("idle");
  await expect(page.getByTestId("ends")).toHaveText("1");
  await expect(page.getByRole("button", { name: "Share" })).toBeFocused();
  expect(await track.evaluate(({ readyState }) => readyState)).toBe("ended");
});
