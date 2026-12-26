import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

test("hangs the first quotation mark out, so that the lines begin at one edge", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await openPiece(page, { id: "testimonial-single", show: "block" });
  const starts = await page.locator("[data-slot=blockquote-words]").evaluate((words) => {
    const { left } = words.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(words);
    const lines = new Map<number, number>();
    for (const { top, left: x, width } of range.getClientRects()) {
      if (width < 1) continue;
      const line = Math.round(top / 8);
      lines.set(line, Math.min(lines.get(line) ?? Number.POSITIVE_INFINITY, x - left));
    }
    return [...lines.values()];
  });
  expect(starts.length).toBeGreaterThan(2);
  for (const start of starts) expect(Math.abs(start)).toBeLessThan(4);
});
