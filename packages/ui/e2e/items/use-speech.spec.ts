import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-speech");

/** WebKit's voice on Linux doesn't tell where it is in the text, and takes its time whatever the rate says. */
const isSlow = (browserName: string) => browserName === "webkit" && process.platform === "linux";

/** Speaks without a sound. A machine without a voice, as GitHub's, has nothing to test. */
async function openWithVoice(page: Page) {
  await page.addInitScript(() => {
    const speak = window.speechSynthesis?.speak;
    if (!speak) return;
    speechSynthesis.speak = (line) => {
      line.volume = 0;
      speak.call(speechSynthesis, line);
    };
  });
  await open(page, "Page");
  const hasVoice = await page.evaluate(async () => {
    for (let tries = 0; tries < 20 && window.speechSynthesis; tries++) {
      if (speechSynthesis.getVoices().length > 0) return true;
      await new Promise((done) => setTimeout(done, 100));
    }
    return false;
  });
  test.skip(!hasVoice, "This machine has no voice.");
  const reader = (name: string) => {
    const group = page.getByRole("group", { name });
    return {
      press: (button: string) => group.getByRole("button", { name: button, exact: true }).click(),
      said: expect(group.locator("output")),
      word: expect(group.locator("mark")),
    };
  };
  return { first: reader("First"), second: reader("Second") };
}

test("speaks, tells the words, rests and goes on @engines", async ({ page, browserName }) => {
  const { first } = await openWithVoice(page);
  await first.press("Short");
  await first.said.toHaveText("speaking, ended 0");
  await first.said.toHaveText("idle, ended 1");
  test.skip(isSlow(browserName), "Its voice tells no words and takes its time.");
  await first.press("Long");
  await first.said.toHaveText("speaking, ended 1");
  await first.word.toHaveText(/One|two|three/);
  await first.press("Pause");
  await first.said.toHaveText("paused, ended 1");
  await first.press("Go on");
  await first.said.toHaveText("speaking, ended 1");
  await first.said.toHaveText("idle, ended 2", { timeout: 20_000 });
});

test("gives way to another component, and to code without the hook @engines", async ({
  page,
  browserName,
}) => {
  test.skip(isSlow(browserName), "Its voice tells no words and takes its time.");
  const { first, second } = await openWithVoice(page);
  await first.press("Long");
  await first.said.toHaveText("speaking, ended 0");
  await first.word.toHaveText(/One|two|three/);
  await second.press("Long");
  await first.said.toHaveText("idle, ended 0");
  await second.said.toHaveText("speaking, ended 0");
  await second.word.toHaveText(/One|two|three/);
  await page.getByRole("button", { name: "Sample" }).click();
  await second.said.toHaveText("idle, ended 0");
  // The sample is still spoken.
  expect(await page.evaluate(() => speechSynthesis.speaking || speechSynthesis.pending)).toBe(true);
  await expect.poll(() => page.evaluate(() => speechSynthesis.speaking)).toBe(false);
  await first.press("Long");
  await first.press("Stop");
  await first.said.toHaveText("idle, ended 0");
  await expect.poll(() => page.evaluate(() => speechSynthesis.speaking)).toBe(false);
});
