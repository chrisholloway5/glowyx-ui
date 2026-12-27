import { expect, type Page, test } from "@playwright/test";
import { devices } from "./devices.js";
import { needs } from "./engines.js";
import { itemPage } from "./page.js";

const { open } = itemPage("use-voice-recorder");

test.use(devices());
test.beforeEach(({ browserName }) => needs("a microphone", browserName));

const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const state = (page: Page) => page.getByRole("status");
const tracks = (page: Page) => page.evaluate(() => window.tracks.map((track) => track.readyState));

test("records, pauses, and hands over a sound of the length without the pause", async ({
  page,
}) => {
  await open(page, "Recorder");
  await press(page, "start");
  await expect(state(page)).toHaveText("recording");
  await expect
    .poll(async () => Number(await page.getByTestId("pieces").innerText()))
    .toBeGreaterThan(2);
  await press(page, "pause");
  await expect(state(page)).toHaveText("paused");
  expect(await tracks(page)).toEqual(["live"]);
  await page.waitForTimeout(1500);
  await press(page, "resume");
  await expect(state(page)).toHaveText("recording");
  const began = Date.now();
  await press(page, "stop");
  await expect(page.getByTestId("note")).not.toHaveText("none");
  expect(Date.now() - began).toBeLessThan(5000);
  const [type, duration, size] = (await page.getByTestId("note").innerText()).split(" ");
  expect(type).toMatch(/^audio\/(webm|mp4|ogg)/);
  expect(Number(size)).toBeGreaterThan(100);
  expect(Number(duration)).toBeGreaterThan(200);
  await expect(state(page)).toHaveText("idle");
  expect(await tracks(page)).toEqual(["ended"]);
});

test("cancel turns the microphone off and hands over nothing", async ({ page }) => {
  await open(page, "Recorder");
  await press(page, "start");
  await expect(state(page)).toHaveText("recording");
  await press(page, "cancel");
  await expect(state(page)).toHaveText("idle");
  expect(await tracks(page)).toEqual(["ended"]);
  await page.waitForTimeout(200);
  await expect(page.getByTestId("note")).toHaveText("none");
});
