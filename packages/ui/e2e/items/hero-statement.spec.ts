import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const tag = "@engines";
const open = (page: Page, props?: Readonly<Record<string, unknown>>) =>
  openPiece(page, { id: "hero-statement", show: "block" }, { props });
const title = (page: Page) => page.getByRole("heading", { level: 1 });

/** What is wrong with the pictures and the page at this width. */
const faults = (page: Page) =>
  title(page).evaluate((heading) => {
    const found: string[] = [];
    for (const picture of heading.querySelectorAll<HTMLElement>("span[aria-hidden]")) {
      const words = picture.parentElement?.firstChild as Text;
      const range = document.createRange();
      range.setStart(words, Math.max(0, words.length - 1));
      range.setEnd(words, words.length);
      const letter = range.getBoundingClientRect();
      const box = picture.getBoundingClientRect();
      const middle = (box.top + box.bottom) / 2;
      if (middle < letter.top || middle > letter.bottom) found.push(`${words.data}: a new line`);
      if (box.left < letter.right - 2) found.push(`${words.data}: covered`);
    }
    const { scrollWidth, clientWidth } = document.documentElement;
    if (scrollWidth > clientWidth) found.push(`${scrollWidth} px wide`);
    return found;
  });

test("no picture begins a line, at any width", { tag }, async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 800 });
  await open(page);
  await expect(title(page).locator("span[aria-hidden]")).toHaveCount(2);
  for (let width = 240; width <= 1410; width += 30) {
    await page.setViewportSize({ width, height: 800 });
    expect(await faults(page), `${width} px`).toEqual([]);
  }
});

test("a long word breaks before its picture, and stays on a phone", { tag }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const word of ["Unternehmensgründungshaus", "Donaudampfschifffahrtsgesellschaftskapitän"]) {
    await open(page, { title: `Das ${word} {1} am Hafen {2}.` });
    expect(await faults(page), word).toEqual([]);
    const sizes = await title(page).evaluate((one) =>
      Number.parseFloat(getComputedStyle(one).fontSize),
    );
    expect(sizes).toBeGreaterThan(24);
  }
});

test("its pictures leave the lines as high as they are", { tag }, async ({ page }) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    const lines = await title(page).evaluate((one) => {
      const { height } = one.getBoundingClientRect();
      return height / Number.parseFloat(getComputedStyle(one).lineHeight);
    });
    expect(Math.abs(lines - Math.round(lines)), `${width} px: ${lines} lines`).toBeLessThan(0.03);
  }
});

test("the sentence grows with the reader's text size", async ({ page }) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    const sizeOf = () =>
      title(page).evaluate((one) => Number.parseFloat(getComputedStyle(one).fontSize));
    const before = await sizeOf();
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    expect(await sizeOf(), `${width} px`).toBeGreaterThan(before * 1.1);
    expect(await faults(page), `${width} px`).toEqual([]);
  }
});
