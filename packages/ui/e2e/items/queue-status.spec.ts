import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("queue-status");

for (const width of [320, 1920]) {
  test(`tiles fit ${width} pixels, side by side when there is room`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page, "Wall");
    const rows = page.getByRole("listitem");
    const tops = await rows.evaluateAll((all) => all.map((li) => li.getBoundingClientRect().top));
    expect(new Set(tops).size < tops.length).toBe(width > 320);
    const wide = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(wide).toBeLessThanOrEqual(0);
  });
}
