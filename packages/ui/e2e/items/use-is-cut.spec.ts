import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-is-cut.fixture");
const everywhere = { tag: "@engines" };

const letters = (text: Locator) =>
  text.evaluate((text) => {
    const range = document.createRange();
    range.selectNodeContents(text);
    return range.getBoundingClientRect().width;
  });
const setWidth = (text: Locator, width: number) =>
  text.evaluate((text, width) => {
    text.style.width = `${width}px`;
  }, width);
const cut = (text: Locator, answer: boolean) =>
  expect(text).toHaveAttribute("data-cut", String(answer));

for (const zoom of [1, 1.25]) {
  test(`one line: half a pixel decides, at ${zoom * 100}%`, everywhere, async ({ browser }) => {
    const page = await browser.newPage({ deviceScaleFactor: zoom });
    await open(page);
    const line = page.getByTestId("line");
    await cut(line, false);
    const width = await letters(line);
    await setWidth(line, width - 0.5);
    await cut(line, true);
    await setWidth(line, width + 0.05);
    await cut(line, false);
    await setWidth(line, width - 20);
    await cut(line, true);
    await page.close();
  });
}

test("lines: letters that hang below a tight line are not cut", everywhere, async ({ page }) => {
  await open(page);
  const lines = page.getByTestId("lines");
  await cut(lines, false);
  await setWidth(lines, 120);
  await cut(lines, true);
  await setWidth(lines, 320);
  await cut(lines, false);
});

test("a text that is shown later is measured then", everywhere, async ({ page }) => {
  await open(page);
  const hidden = page.getByTestId("hidden");
  await cut(hidden, false);
  await page.locator("#closed").evaluate((closed) => {
    closed.style.display = "block";
  });
  await cut(hidden, true);
});

test("a font that comes late is measured again", everywhere, async ({ page }) => {
  await open(page);
  const line = page.getByTestId("line");
  // The same box with other letters: nothing but the font tells.
  await setWidth(line, (await letters(line)) + 2);
  await cut(line, false);
  await line.evaluate((line) => {
    line.style.letterSpacing = "1px";
    document.fonts.dispatchEvent(new Event("loadingdone"));
  });
  await cut(line, true);
});
