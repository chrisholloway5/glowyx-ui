import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import { needs } from "./engines.js";

const open = fixture("../items/audio-player.fixture");

const player = (page: Page, name: string) =>
  page.locator(`[data-slot=media-player][aria-label="${name}"]`);
const heightOf = async (page: Page, name: string) =>
  (await player(page, name).boundingBox())?.height ?? 0;

test("a recording that doesn't know its length shows the true one, from the start", async ({
  page,
  browserName,
}) => {
  needs("a recorder", browserName);
  await open(page);
  // What the files say of themselves, each under its address.
  await page.evaluate(() => {
    const lengths: Record<string, number[]> = {};
    Object.assign(window, { lengths });
    document.addEventListener(
      "durationchange",
      ({ target }) => {
        const { currentSrc, duration } = target as HTMLAudioElement;
        lengths[currentSrc] = [...(lengths[currentSrc] ?? []), duration];
      },
      true,
    );
  });
  await page.getByRole("button", { name: "Record" }).click();
  const recorded = player(page, "Recorded");
  // A second and a half, or a little more on a full machine.
  await expect(recorded).toContainText(/0:00 \/ 0:0[1-4]/);
  await expect(recorded.getByRole("slider")).toBeEnabled();
  // Or there would have been nothing to look for. Firefox reads a recording to its end and finds the length itself.
  const lengths = await recorded
    .locator("audio")
    .evaluate(
      (audio: HTMLAudioElement) =>
        (window as unknown as { lengths: Record<string, number[]> }).lengths[audio.currentSrc],
    );
  if (browserName === "firefox") expect(lengths?.[0]).toBeGreaterThan(1);
  else expect(lengths?.[0]).toBe(Number.POSITIVE_INFINITY);
  await recorded.getByRole("button", { name: "Play, Recorded" }).click();
  await expect(recorded.getByRole("button", { name: "Play again, Recorded" })).toBeVisible();
});

test("a file with a known length isn't asked for before play", async ({ page }) => {
  const asked: string[] = [];
  await page.route("https://files.test/**", (route) => {
    asked.push(route.request().url());
    return route.abort();
  });
  await open(page);
  await expect(player(page, "Walk")).toContainText("0:00 / 0:20");
  await expect(player(page, "Far")).toContainText("0:00 / 0:20");
  expect(asked).toEqual([]);
  await player(page, "Far").getByRole("button", { name: "Play, Far" }).click();
  await expect(player(page, "Far").getByRole("alert")).toBeVisible();
  expect(asked.length).toBeGreaterThan(0);
});

for (const width of [1280, 320]) {
  test(`a broken file keeps the height at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    const broken = player(page, "Broken");
    const before = await heightOf(page, "Broken");
    await broken.getByRole("button", { name: "Play, Broken" }).click();
    await expect(broken.getByRole("alert")).toContainText("can’t be played");
    expect(await heightOf(page, "Broken")).toBe(before);
    await expect(broken.getByRole("button", { name: "Try again, Broken" })).toBeFocused();
  });
}

test("leaving the page stops the sound", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const audio = await player(page, "Walk").locator("audio").elementHandle();
  await player(page, "Walk").getByRole("button", { name: "Play, Walk" }).click();
  await expect
    // Not its time: WebKit on a computer without a loudspeaker plays, but stays where it is.
    .poll(() => audio?.evaluate((audio) => (audio as HTMLAudioElement).paused))
    .toBe(false);
  await page.getByRole("button", { name: "Leave" }).click();
  await expect
    .poll(() => audio?.evaluate((audio) => (audio as HTMLAudioElement).paused))
    .toBe(true);
});

test("a narrow bar keeps the title and play, and its thumb stays inside the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await open(page);
  const bar = page.getByRole("region", { name: "Below" });
  await expect(bar.getByText("Below", { exact: true })).toBeVisible();
  await expect(bar.getByRole("button", { name: "Play, Below" })).toBeVisible();
  await expect(bar.getByRole("button", { name: "Next" })).toBeHidden();
  await expect(bar.getByRole("button", { name: "Mute" })).toBeHidden();
  await bar.getByRole("slider", { name: "Seek" }).focus();
  await page.keyboard.press("End");
  await expect(bar.getByRole("slider", { name: "Seek" })).toHaveAttribute(
    "aria-valuetext",
    /^20 seconds/,
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.setViewportSize({ width: 1000, height: 800 });
  await expect(bar.getByRole("button", { name: "Next" })).toBeVisible();
  await expect(bar.getByRole("button", { name: "Mute" })).toBeVisible();
});
