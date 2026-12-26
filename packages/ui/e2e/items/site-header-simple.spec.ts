import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "site-header-simple", show: "block" };

for (const align of ["start", "center", "end"]) {
  test(`has every link at every width, in the bar or in the sheet: ${align}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await openPiece(page, show, { props: { align } });
    const header = page.locator("header");
    const menu = header.getByRole("button", { name: "Menu" });
    const seen = new Set<string>();
    for (const width of [320, 390, 640, 768, 832, 896, 960, 1024, 1280, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      const inBar = await header.locator("nav a:visible").count();
      const hasMenu = await menu.isVisible();
      expect([inBar, hasMenu], `${width}`).toEqual(hasMenu ? [0, true] : [5, false]);
      seen.add(`${hasMenu}`);
      // One row, and none of it over its neighbour.
      expect((await header.boundingBox())?.height, `${width}`).toBeLessThan(70);
      const over = await header.evaluate((bar) => {
        const boxes = Array.from(bar.querySelectorAll("a, button"), (one) =>
          one.getBoundingClientRect(),
        )
          .filter(({ width }) => width > 0)
          .sort((a, b) => a.left - b.left);
        return boxes.some((box, at) => box.right > (boxes[at + 1]?.left ?? innerWidth) + 0.5);
      });
      expect(over, `${width}`).toBe(false);
    }
    expect(seen.size).toBe(2);
  });
}

test("closes its sheet when the window grows", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.locator("header nav")).toBeVisible();
});

test("without scripts has all links in a phone's bar, and no button that does nothing", async ({
  browser,
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  const still = await withoutScripts(browser, page);
  await expect(still.locator("header nav a:visible")).toHaveCount(5);
  await expect(still.getByRole("button", { name: "Menu" })).toBeHidden();
  await still.context().close();
});
