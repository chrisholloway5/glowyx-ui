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

test("a name in the list is never broken to make room for its numbers", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "List");
  for (const width of [320, 380, 420, 460, 500, 640]) {
    await page.setViewportSize({ width, height: 800 });
    const heights = await page
      .locator("[data-slot=queue-status-name]")
      .evaluateAll((all) => all.map((name) => name.getBoundingClientRect().height));
    for (const height of heights) expect(height, `at ${width} pixels`).toBeLessThan(30);
  }
});
