import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/icon-text.fixture");
const everywhere = { tag: "@engines" };

const measure = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((root) => {
    const icon = (root.querySelector("svg") as SVGElement).getBoundingClientRect();
    const words = root.querySelector("[data-slot=icon-text-words]") as HTMLElement;
    const range = document.createRange();
    range.selectNodeContents(words);
    const lines = [...range.getClientRects()];
    const { fontSize } = getComputedStyle(root);
    const [first] = lines as [DOMRect];
    return {
      apart: Math.abs((icon.top + icon.bottom) / 2 - (first.top + first.bottom) / 2),
      size: icon.width / Number.parseFloat(fontSize),
      lines: new Set(lines.map(({ top }) => top)).size,
      wide: root.scrollWidth - root.clientWidth,
    };
  });

test(
  "the icon is in the middle of the first of several lines, at any size",
  everywhere,
  async ({ page }) => {
    await open(page);
    for (const id of ["lead", "body", "body-sm", "caption", "title"]) {
      const { apart, size, lines } = await measure(page, id);
      expect(lines, id).toBeGreaterThan(1);
      expect(apart, id).toBeLessThanOrEqual(0.75);
      // Whatever size the drawing brings.
      expect(size, id).toBeCloseTo(1.1, 1);
    }
  },
);

test("a long word breaks, and doesn't squash the icon", everywhere, async ({ page }) => {
  await open(page);
  const { size, wide } = await measure(page, "long");
  expect(size).toBeCloseTo(1.1, 1);
  expect(wide).toBeLessThanOrEqual(0);
});

test(
  "in a sentence the icon stays with the word beside it, at any width",
  everywhere,
  async ({ page }) => {
    await open(page);
    const sentence = page.getByTestId("inline");
    for (let width = 100; width <= 340; width += 6) {
      const same = await sentence.evaluate((sentence, width) => {
        sentence.style.width = `${width}px`;
        return ["start", "end"].map((id) => {
          const root = sentence.querySelector(`[data-testid=${id}]`) as HTMLElement;
          const icon = (root.querySelector("svg") as SVGElement).getBoundingClientRect();
          const text = [...root.childNodes].find(
            (node) => node.nodeType === Node.TEXT_NODE,
          ) as Text;
          const range = document.createRange();
          const at = id === "start" ? 0 : text.length - 1;
          range.setStart(text, at);
          range.setEnd(text, at + 1);
          const letter = range.getBoundingClientRect();
          const middle = (icon.top + icon.bottom) / 2;
          return middle > letter.top && middle < letter.bottom;
        });
      }, width);
      expect(same, `at ${width}px`).toEqual([true, true]);
    }
  },
);

test(
  "in a sentence the gap lies between the icon and its word, also when they run against the page",
  everywhere,
  async ({ page }) => {
    await open(page, { dir: "rtl" });
    const gaps = await page.getByTestId("inline").evaluate((sentence) => {
      sentence.style.width = "900px";
      return ["start", "end"].map((id) => {
        const root = sentence.querySelector(`[data-testid=${id}]`) as HTMLElement;
        const icon = (root.querySelector("svg") as SVGElement).getBoundingClientRect();
        const text = [...root.childNodes].find((node) => node.nodeType === Node.TEXT_NODE) as Text;
        const range = document.createRange();
        range.selectNodeContents(text);
        const words = range.getBoundingClientRect();
        return Math.max(icon.left - words.right, words.left - icon.right);
      });
    });
    // 0.35 of the size of the text, which is 16px.
    for (const gap of gaps) expect(gap).toBeGreaterThan(4);
  },
);

test("without an icon the words begin at the edge", async ({ page }) => {
  await open(page);
  const gap = await page.getByTestId("none").evaluate((root) => {
    const range = document.createRange();
    range.selectNodeContents(root);
    return range.getBoundingClientRect().left - root.getBoundingClientRect().left;
  });
  expect(gap).toBeCloseTo(0, 0);
});
