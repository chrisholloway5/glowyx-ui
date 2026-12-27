import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/heading.fixture");
const everywhere = { tag: "@engines" };

test("a word wider than its box is broken", everywhere, async ({ page }) => {
  await open(page);
  const { inner, outer } = await page.getByTestId("narrow").evaluate((box) => ({
    inner: box.scrollWidth,
    outer: box.clientWidth,
  }));
  expect(inner).toBe(outer);
});

test("lines cuts after so many, and the last keeps its tails", everywhere, async ({ page }) => {
  await open(page);
  const cut = await page.getByTestId("cut").evaluate((heading) => {
    const { lineHeight, fontSize } = getComputedStyle(heading);
    return {
      lines: heading.clientHeight / Number.parseFloat(lineHeight),
      room:
        (heading.clientHeight - 2 * Number.parseFloat(lineHeight)) / Number.parseFloat(fontSize),
      whole: heading.scrollHeight > heading.clientHeight,
    };
  });
  expect(Math.floor(cut.lines)).toBe(2);
  expect(cut.room).toBeGreaterThan(0.05);
  expect(cut.whole).toBe(true);
});
