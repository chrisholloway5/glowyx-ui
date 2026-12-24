import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/price.fixture");

test("in a narrow column it wraps between the two prices, never within one", async ({ page }) => {
  await openPage(page);
  const lines = await page.locator("[data-slot=price]").evaluate((price) => {
    const walker = document.createTreeWalker(price, NodeFilter.SHOW_TEXT);
    const found: { text: string; tops: number[] }[] = [];
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent ?? "";
      // The amounts as they are seen, without the sentences that are only read.
      if (!/^\d.*kr$/.test(text)) continue;
      const range = document.createRange();
      range.selectNodeContents(walker.currentNode);
      const tops = [...range.getClientRects()].map((rect) => Math.round(rect.top));
      found.push({ text, tops: [...new Set(tops)] });
    }
    return found;
  });
  expect(lines).toHaveLength(2);
  for (const { text, tops } of lines) expect(tops, text).toHaveLength(1);
  expect(lines[0]?.tops[0]).toBeLessThan(lines[1]?.tops[0] ?? 0);
});
