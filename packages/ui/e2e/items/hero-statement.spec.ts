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

test("signs above and below the letters have room between the lines", async ({ page }) => {
  const looks: [string, boolean][] = [
    ["We plant trees {1} and wait.", false],
    ["हम पेड़ लगाते हैं {1} और रुकते हैं।", true],
    ["نزرع الأشجار {1} وننتظر.", true],
    ["Chúng tôi trồng cây {1} và để lại ghế.", true],
  ];
  for (const [words, isTall] of looks) {
    await open(page, { title: words });
    const [height, spacing] = await title(page).evaluate((one) => {
      const { lineHeight, fontSize, letterSpacing } = getComputedStyle(one);
      return [Number.parseFloat(lineHeight) / Number.parseFloat(fontSize), letterSpacing];
    });
    expect((height ?? 0) > 1.2, `${words}: ${height}`).toBe(isTall);
    // Joined letters would be pushed into each other.
    expect(spacing === "normal" || spacing === "0px", words).toBe(isTall);
  }
});

test("a picture stands as far from the word after it as from its own", { tag }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, { title: "木を植え{1}ます。" });
  const [before, after] = await title(page).evaluate((heading) => {
    const picture = heading.querySelector("span[aria-hidden]") as HTMLElement;
    const edge = (words: Node | null | undefined, from: number) => {
      const range = document.createRange();
      range.setStart(words as Node, from);
      range.setEnd(words as Node, from + 1);
      return range.getBoundingClientRect();
    };
    const own = picture.previousSibling as Text;
    const box = picture.getBoundingClientRect();
    return [
      box.left - edge(own, own.length - 1).right,
      edge(picture.parentElement?.nextSibling, 0).left - box.right,
    ];
  });
  expect(before).toBeGreaterThan(5);
  expect(Math.abs((after ?? 0) - (before ?? 0))).toBeLessThan(8);
});

test("no Korean word is cut in two", { tag }, async ({ page }) => {
  await open(page, {
    title: "우리는 벽을 허물고 나무를 심고 {1} 햇빛이 드는 곳에 의자 하나를 {2} 남겨 둡니다.",
  });
  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 800 });
    const cut = await title(page).evaluate((heading) => {
      const tops: number[] = [];
      const letters: string[] = [];
      const texts = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
      while (texts.nextNode()) {
        const words = texts.currentNode as Text;
        for (let at = 0; at < words.length; at++) {
          const range = document.createRange();
          range.setStart(words, at);
          range.setEnd(words, at + 1);
          letters.push(words.data[at] ?? "");
          tops.push(Math.round(range.getBoundingClientRect().top / 10));
        }
      }
      return letters.filter(
        (letter, at) =>
          at > 0 &&
          /\S/.test(letter) &&
          /\S/.test(letters[at - 1] ?? "") &&
          tops[at] !== tops[at - 1],
      );
    });
    expect(cut, `${width} px`).toEqual([]);
  }
});

test("the letters are as large as the sentence is short", { tag }, async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const sizeOf = async (words?: string) => {
    await open(page, words ? { title: words } : undefined);
    return title(page).evaluate((one) => Number.parseFloat(getComputedStyle(one).fontSize));
  };
  const long = `${"We plant trees and wait. ".repeat(6)}`;
  const [usual, small] = [await sizeOf(), await sizeOf(long)];
  // About a twelfth of the page's width for the usual sentence, and still a headline for a long one.
  expect(usual).toBeGreaterThan(95);
  expect(small).toBeLessThan(usual * 0.8);
  expect(small).toBeGreaterThan(60);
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
