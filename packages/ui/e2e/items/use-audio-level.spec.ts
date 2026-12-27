import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-audio-level.fixture");

const heard = (page: Page, name: string) => page.evaluate((name) => window.heard[name], name);
const level = async (page: Page, name: string) => (await heard(page, name))?.level;
const loudest = async (page: Page, name: string) => (await heard(page, name))?.loudest;
const press = (page: Page, name: string) => page.getByRole("button", { name }).click();

test("two meters hear one player, once it plays @engines", async ({ page, browserName }) => {
  test.skip(
    browserName === "firefox" && process.platform === "linux",
    "without a sound device, its AudioContext stands still",
  );
  const said: string[] = [];
  page.on("console", (message) => said.push(message.text()));
  await open(page);
  await expect.poll(() => level(page, "player")).toBe(0);
  // A press first, as somebody makes who starts a player.
  await page.locator("body").click();
  await page.locator("audio").evaluate((audio: HTMLAudioElement) => audio.play());
  const renders = await page.evaluate(() => window.renders);
  await expect.poll(() => level(page, "player")).toBeGreaterThan(0.5);
  await expect.poll(() => level(page, "player too")).toBeGreaterThan(0.5);
  // 150 Hz is in the second of eight bands, at whatever rate the device works.
  await expect.poll(() => loudest(page, "player")).toBe(1);
  expect(await page.evaluate(() => window.renders)).toBe(renders);

  await page.locator("audio").evaluate((audio: HTMLAudioElement) => audio.pause());
  await expect.poll(() => level(page, "player")).toBe(0);
  expect(said).toEqual([]);
});

test("a stream is measured, and goes on when the meter has gone", async ({ page }) => {
  await open(page);
  await press(page, "Tone");
  await expect.poll(() => level(page, "stream")).toBeGreaterThan(0.8);
  // 5000 Hz is in the last.
  await expect.poll(() => loudest(page, "stream")).toBe(7);
  await press(page, "Close");
  await expect(page.getByRole("status")).toHaveText("live");
  // The tone's own context runs on. The hook's are closed.
  await expect
    .poll(() =>
      page.evaluate(() => window.contexts.map(({ state }) => state).filter((s) => s !== "closed")),
    )
    .toEqual(["running"]);
});

test("a player is still heard when its meters have gone", async ({ page }) => {
  await open(page);
  await page.locator("body").click();
  await page.locator("audio").evaluate((audio: HTMLAudioElement) => audio.play());
  await expect.poll(() => level(page, "player")).toBeGreaterThan(0.5);
  await press(page, "Close");
  expect(
    await page.evaluate(() => window.contexts.filter(({ state }) => state === "running").length),
  ).toBe(1);
});
