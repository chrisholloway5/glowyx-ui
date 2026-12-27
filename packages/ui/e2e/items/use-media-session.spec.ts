import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-media-session");

/** No test can press a button of the system, so the page keeps what the browser was given for it. */
test.beforeEach(({ page }) =>
  page.addInitScript(() => {
    if (!("mediaSession" in navigator)) return;
    const given = new Map<string, MediaSessionActionHandler | null>();
    const real = MediaSession.prototype.setActionHandler;
    MediaSession.prototype.setActionHandler = function (action, handler) {
      real.call(this, action, handler);
      given.set(action, handler);
    };
    Object.assign(window, {
      knows: (action: MediaSessionAction) => given.has(action),
      press: (action: MediaSessionAction, seekTime?: number) =>
        given.get(action)?.({ action, ...(seekTime !== undefined && { seekTime }) }),
    });
  }),
);

const press = (page: Page, action: MediaSessionAction, seekTime?: number) =>
  page.evaluate(
    ([action, seekTime]) =>
      (window as unknown as { press: (action: string, seekTime?: number) => void }).press(
        action,
        seekTime,
      ),
    [action, seekTime] as const,
  );

/** Whether the browser took a button for it. WebKit on Linux has none that goes to a place. */
const knows = (page: Page, action: MediaSessionAction) =>
  page.evaluate(
    (action) => (window as unknown as { knows: (action: string) => boolean }).knows(action),
    action,
  );

/** WebKit on Windows has none. */
async function openPage(page: Page, scene: string) {
  await open(page, scene);
  test.skip(!(await page.evaluate(() => "mediaSession" in navigator)), "It has no such panel.");
}

const panel = (page: Page) =>
  page.evaluate(() => {
    const { metadata, playbackState } = navigator.mediaSession;
    return `${metadata?.title}, ${playbackState}`;
  });

test("gives the panel to who began to play last, and its buttons drive that one @engines", async ({
  page,
}) => {
  await openPage(page, "Page");
  expect(await panel(page)).toBe("Night Bus, paused");
  await page.getByRole("button", { name: "Low Tide" }).click();
  await expect.poll(() => panel(page)).toBe("Low Tide, playing");
  await press(page, "seekto", 12);
  await press(page, "seekforward");
  const place = (await knows(page, "seekto")) ? 22 : 10;
  const tide = page.getByRole("button", { name: "Low Tide" });
  await expect(tide).toHaveText(`Low Tide: plays at ${place}`);
  await press(page, "pause");
  await expect(tide).toHaveText(`Low Tide: rests at ${place}`);
  await page.getByRole("button", { name: "Night Bus" }).click();
  await expect.poll(() => panel(page)).toBe("Night Bus, playing");
  await page.getByRole("button", { name: "Away" }).click();
  await expect.poll(() => panel(page)).toBe("Low Tide, paused");
});

test("keeps the page when the browser can't read the address of a picture @engines", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.reportError = (error) => Object.assign(window, { reported: String(error) });
  });
  await openPage(page, "Broken");
  expect(await panel(page)).toBe("Low Tide, paused");
  expect(await page.evaluate(() => (window as { reported?: string }).reported)).toMatch(
    /TypeError/,
  );
});
