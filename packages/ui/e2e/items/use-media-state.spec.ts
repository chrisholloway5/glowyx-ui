import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-media-state.fixture");

function player(page: Page, name: string) {
  const section = page.getByRole("region", { name });
  return {
    press: (button: string) => section.getByRole("button", { name: button }).click(),
    state: async () => JSON.parse((await section.getByRole("status").textContent()) ?? ""),
  };
}

test("follows a real sound, whoever plays it", async ({ page }) => {
  const faults: Error[] = [];
  page.on("pageerror", (error) => faults.push(error));
  await open(page);
  const { press, state } = player(page, "Tone");
  await expect.poll(state).toMatchObject({ paused: true, duration: 10 });

  await press("Play");
  await expect
    .poll(async () => (await state()).time, { timeout: 10_000 })
    .toBeGreaterThanOrEqual(1);
  expect(await state()).toMatchObject({ paused: false });

  // Not through the store: the browser's own controls and a headset do it this way.
  await page.evaluate(() => document.querySelector("audio")?.pause());
  await expect.poll(state).toMatchObject({ paused: true });

  await press("End");
  await expect.poll(state).toMatchObject({ time: 10 });
  expect(faults).toEqual([]);
});

test("knows that no source could be played, also when it comes too late to hear it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await expect
    .poll(player(page, "Broken").state)
    .toMatchObject({ paused: true, error: "unsupported" });
});
