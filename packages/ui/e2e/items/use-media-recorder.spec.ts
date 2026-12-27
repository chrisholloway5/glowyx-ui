import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-media-recorder.fixture", "body{margin:0}");

const press = (page: Page, name: string) => page.getByRole("button", { name }).click();
const state = (page: Page) => page.getByTestId("state");

test("records a canvas into a film that plays, without its pause", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const records = await page.evaluate(
    () => "MediaRecorder" in window && "captureStream" in HTMLCanvasElement.prototype,
  );
  test.skip(!records, "this browser records no films");
  await press(page, "Record");
  await expect(state(page)).toHaveText("recording");
  const began = Date.now();
  await page.waitForTimeout(700);
  await press(page, "Pause");
  await expect(state(page)).toHaveText("paused");
  await page.waitForTimeout(1500);
  await press(page, "Go on");
  await expect(state(page)).toHaveText("recording");
  await page.waitForTimeout(500);
  await press(page, "Stop");
  await expect(state(page)).toHaveText("idle");
  const whole = Date.now() - began;

  await expect(page.locator("output")).toHaveText(/^true \d+ video\/(webm|mp4)$/);
  const tenths = Number((await page.locator("output").innerText()).split(" ")[1]);
  expect(tenths).toBeGreaterThanOrEqual(11);
  // Without the time it rested.
  expect(tenths * 100).toBeLessThan(whole - 1300);
  await expect(page.getByTestId("size")).toHaveText("160x90");
});
