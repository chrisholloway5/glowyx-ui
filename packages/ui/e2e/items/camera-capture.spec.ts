import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("camera-capture");

// Chromium's own two cameras, which show a clock, and a yes to every question for them.
test.use({
  launchOptions: {
    args: ["--use-fake-device-for-media-stream=device-count=2", "--use-fake-ui-for-media-stream"],
  },
});

const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const states = (page: Page) =>
  page.evaluate(() => window.streams.map((stream) => stream.getTracks()[0]?.readyState));
const boxOf = async (page: Page, slot: string) => {
  const box = await page.locator(`[data-slot=camera-capture-${slot}]`).boundingBox();
  if (!box) throw new Error(`${slot} has no box`);
  return box;
};

test("a photo from the camera is sent with the form as a file, cut to the guide", async ({
  page,
}) => {
  await open(page, "InAForm");
  // Without a photo the form isn't sent, and the button that starts the camera has the focus.
  await press(page, "Send");
  await expect(page.getByRole("button", { name: "Start camera" })).toBeFocused();
  await page.keyboard.press("Enter");
  const shutter = page.getByRole("button", { name: "Take photo" });
  await expect(shutter).toBeFocused();
  await expect
    .poll(() => page.locator("video").evaluate((video: HTMLVideoElement) => video.videoWidth))
    .toBeGreaterThan(300);
  expect(await page.locator("video").evaluate((video: HTMLVideoElement) => video.paused)).toBe(
    false,
  );

  // The picture fills the stage to its edges, and the guide is a square in the middle.
  const [stage, frame, guide] = [
    await boxOf(page, "stage"),
    await boxOf(page, "frame"),
    await boxOf(page, "guide"),
  ];
  expect(frame.width).toBeCloseTo(stage.width, 0);
  expect(frame.height).toBeCloseTo(stage.height, 0);
  expect(guide.width).toBeCloseTo(guide.height, 0);
  expect(guide.x + guide.width / 2).toBeCloseTo(stage.x + stage.width / 2, 0);

  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Use photo" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Take again" })).toBeFocused();
  await expect.poll(() => states(page)).toEqual(["ended"]);
  await press(page, "Send");
  await expect(page.getByTestId("sent")).toHaveText("1 photo.jpg image/jpeg true true");
});

test("one camera at a time, and none once it is hidden", async ({ page }) => {
  await open(page, "Hidden");
  await press(page, "Start camera");
  await press(page, "Switch camera");
  await expect.poll(() => states(page)).toEqual(["ended", "live"]);
  const ids = await page.evaluate(() =>
    window.streams.map((stream) => stream.getVideoTracks()[0]?.getSettings().deviceId),
  );
  expect(ids[0]).not.toBe(ids[1]);
  await press(page, "Hide");
  await expect.poll(() => states(page)).toEqual(["ended", "ended"]);
  await press(page, "Hide");
  await expect(page.getByRole("button", { name: "Start camera" })).toBeVisible();
});

test.describe("on a phone held sideways", () => {
  test.use({ viewport: { width: 740, height: 360 } });
  test("the picture is seen whole", async ({ page }) => {
    await open(page, "Hidden");
    await page.locator("[data-slot=camera-capture]").evaluate((root) => {
      (root.parentElement as HTMLElement).style.width = "700px";
    });
    await press(page, "Start camera");
    await expect
      .poll(async () => (await boxOf(page, "frame")).height)
      .toBeLessThanOrEqual(0.7 * 360 + 1);
    const [stage, frame] = [await boxOf(page, "stage"), await boxOf(page, "frame")];
    expect(frame.height).toBeCloseTo(stage.height, 0);
    expect(frame.x + frame.width / 2).toBeCloseTo(stage.x + stage.width / 2, 0);
  });
});
