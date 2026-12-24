import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("audio-recorder");

// Chromium's own microphone, which beeps, and a yes to every question for it.
test.use({
  launchOptions: {
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  },
});

const states = (page: Page) =>
  page.evaluate(() => window.microphones.map((stream) => stream.getTracks()[0]?.readyState));

test("with the keyboard alone an answer is recorded, played and sent as a file", async ({
  page,
}) => {
  await open(page, "InAForm");
  // Without a recording the form isn't sent, and the button that records has the focus.
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("button", { name: "Record", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Stop" })).toBeFocused();
  await expect(page.getByRole("timer")).toHaveText("0:01");
  await page.keyboard.press("Enter");
  const play = page.getByRole("button", { name: "Play, Your recording" });
  await expect(play).toBeFocused();
  expect(await states(page)).toEqual(["ended"]);
  // It has a length from the start, which the file of a browser itself doesn't know.
  await expect(page.locator("[data-slot=audio-recorder]")).toContainText("0:01");
  await page.keyboard.press("Enter");
  await expect
    .poll(() => page.locator("audio").evaluate((audio: HTMLAudioElement) => audio.currentTime))
    .toBeGreaterThan(0.2);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByTestId("sent")).toHaveText("1 recording.webm audio/webm true");
});

test("nobody is recorded without seeing it: hidden, it stops and keeps what there is", async ({
  page,
}) => {
  await open(page, "Hidden");
  await page.getByRole("button", { name: "Record", exact: true }).click();
  await expect(page.getByRole("timer")).toHaveText("0:01");
  await page.getByRole("button", { name: "Other tab" }).click();
  await expect.poll(() => states(page)).toEqual(["ended"]);
  await page.getByRole("button", { name: "Other tab" }).click();
  await expect(page.getByRole("button", { name: "Play, Your recording" })).toBeVisible();
});

test("nothing around it moves from the first press to the last", async ({ page }) => {
  await open(page, "Both");
  for (const name of ["Bar", "Card"]) {
    const group = page.getByRole("group", { name, exact: true });
    const height = async () => (await group.boundingBox())?.height ?? 0;
    await group.getByRole("button", { name: "Record", exact: true }).click();
    await expect(group.getByRole("timer")).toHaveText(name === "Bar" ? /0:0\d left/ : "0:01");
    const live = await height();
    const inside = await group.evaluate((root) => {
      const { left, right } = root.getBoundingClientRect();
      return [...root.querySelectorAll("button, [role=timer]")].every((each) => {
        const box = each.getBoundingClientRect();
        return box.left >= left && box.right <= right;
      });
    });
    expect(inside).toBe(true);
    await group.getByRole("button", { name: "Pause" }).click();
    expect(await height()).toBe(live);
    await group.getByRole("button", { name: "Stop" }).click();
    await expect(group.getByRole("button", { name: "Play, Your recording" })).toBeVisible();
    if (name === "Bar") expect(Math.abs((await height()) - live)).toBeLessThanOrEqual(1);
  }
});
