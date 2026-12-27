import type { PlaywrightWorkerOptions } from "@playwright/test";

/**
 * For `test.use()`: a camera and a microphone that the browser only pretends to have, and a yes to every question for
 * them. Chromium's microphone beeps, its cameras show a clock, and there can be two of them. Firefox has one of each,
 * a tone and a coloured picture. Playwright's WebKit lets nobody have either: `needs("a microphone", …)`.
 */
export const devices = (cameras = 1) => ({
  launchOptions: [
    async (
      { browserName }: Pick<PlaywrightWorkerOptions, "browserName">,
      use: (options: PlaywrightWorkerOptions["launchOptions"]) => Promise<void>,
    ) => {
      if (browserName === "chromium") {
        const fake = `--use-fake-device-for-media-stream=device-count=${cameras}`;
        await use({ args: [fake, "--use-fake-ui-for-media-stream"] });
      } else if (browserName === "firefox") {
        const fake = { "media.navigator.streams.fake": true };
        await use({ firefoxUserPrefs: { ...fake, "media.navigator.permission.disabled": true } });
      } else await use({});
    },
    { scope: "worker" },
  ] as never,
});
