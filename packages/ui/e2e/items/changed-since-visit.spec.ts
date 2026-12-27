import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("changed-since-visit");

test.use({ contextOptions: { reducedMotion: "reduce" } });

for (const width of [1000, 320]) {
  test(`Next scrolls to the change and leaves it in sight under a sticky bar, ${width} px wide`, {
    tag: "@engines",
  }, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    await open(page, "Long");
    const part = page.locator("[data-part=address]");
    // From above it, and from below.
    for (const from of [0, 5000]) {
      await page.evaluate((top) => window.scrollTo(0, top), from);
      await page.getByRole("button", { name: "Next change" }).click();
      await expect(part).toBeFocused();
      await expect(part).toBeInViewport({ ratio: 1 });
      const bar = await page.getByRole("group").boundingBox();
      const box = await part.boundingBox();
      expect(box?.y).toBeGreaterThanOrEqual((bar?.y ?? 0) + (bar?.height ?? 0));
    }
  });
}
