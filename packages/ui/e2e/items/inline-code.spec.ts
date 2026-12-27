import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/inline-code.fixture");
const everywhere = { tag: "@engines" };

/** What stands on each line, sign by sign. */
const linesOf = (box: Locator) =>
  box.evaluate((box) => {
    const lines = new Map<number, string>();
    const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = walker.nextNode() as Text; node; node = walker.nextNode() as Text) {
      for (let i = 0; i < node.length; i++) {
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const { top, height } = range.getBoundingClientRect();
        // Text and code have other heights on one line, and one middle, but for a few px.
        const line = Math.round((top + height / 2) / 12);
        const at = [...lines.keys()].find((key) => Math.abs(key - line) <= 1) ?? line;
        lines.set(at, (lines.get(at) ?? "") + node.data.charAt(i));
      }
    }
    return [...lines.values()].map((line) => line.trim());
  });

test("a line with code is as high as one without", everywhere, async ({ page }) => {
  await open(page);
  for (const id of ["body", "title", "fixed"]) {
    const [height, line] = await page
      .getByTestId(id)
      .evaluate((text) => [
        text.getBoundingClientRect().height,
        Number.parseFloat(getComputedStyle(text).lineHeight),
      ]);
    expect(Math.abs((height ?? 0) - (line ?? 0)), id).toBeLessThan(0.6);
  }
});

test("its size is 0.875 of the text's, in any font", everywhere, async ({ page }) => {
  await open(page);
  for (const id of ["in-text", "in-mono"]) {
    await expect(page.getByTestId(id)).toHaveCSS("font-size", "17.5px");
  }
});

test("no line of it sticks out of its text, whatever the width", everywhere, async ({ page }) => {
  await open(page);
  const out = await page.getByTestId("path").evaluate((text) =>
    Array.from({ length: 80 }, (_, i) => 160 + i).filter((width) => {
      text.style.width = `${width}px`;
      const { right } = text.getBoundingClientRect();
      const lines = [...text.querySelectorAll("code")].flatMap((code) => [
        ...code.getClientRects(),
      ]);
      return lines.some((line) => line.right > right + 0.5);
    }),
  );
  expect(out).toEqual([]);
});

test(
  "a long path breaks after its slashes, and is copied as it was written",
  everywhere,
  async ({ page }) => {
    await open(page);
    const path = page.getByTestId("path");
    const lines = await linesOf(path);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines.slice(0, -1)) expect(line).toMatch(/[/-]$/);
    const copied = await path.evaluate((path) => {
      getSelection()?.selectAllChildren(path);
      return getSelection()?.toString().trim();
    });
    expect(copied).toBe("reports/2026/quarter-four/regional/summaries.csv");
  },
);

test("an option is never parted from its dashes", everywhere, async ({ page }) => {
  await open(page);
  const box = page.getByTestId("options");
  for (let width = 90; width <= 330; width += 12) {
    await box.evaluate((box, width) => {
      box.style.width = `${width}px`;
    }, width);
    for (const line of await linesOf(box)) expect(line, `at ${width}px`).not.toMatch(/-$/);
  }
});

test("it reads left to right on a right-to-left page", async ({ page }) => {
  await open(page);
  const [first, last] = await page.getByTestId("rtl").evaluate((code) => {
    const words = [...code.querySelectorAll("span")];
    return [words[0], words.at(-1)].map((word) => word?.getBoundingClientRect().left ?? 0);
  });
  expect(first).toBeLessThan(last ?? 0);
});
