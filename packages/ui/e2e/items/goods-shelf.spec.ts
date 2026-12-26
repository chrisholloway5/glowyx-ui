import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

test("boards run through, things stand on them, and their sizes hold at every width", async ({
  page,
}) => {
  await openPiece(page, { id: "goods-shelf", show: "goods-shelf-many-boards" });
  const list = page.getByRole("list", { name: "Bowls, mugs and lamps" });
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const found = await list.evaluate((ul) => {
      const outer = ul.getBoundingClientRect();
      return [...ul.children].map((li) => {
        const box = (slot: string) =>
          li.querySelector(`[data-slot=${slot}]`)?.getBoundingClientRect() as DOMRect;
        const [board, thing, tag] = [
          "goods-shelf-board",
          "goods-shelf-thing",
          "goods-shelf-tag",
        ].map(box) as [DOMRect, DOMRect, DOMRect];
        return {
          name: li.querySelector("h3")?.textContent,
          top: Math.round(board.top),
          height: thing.height,
          stands: thing.bottom - board.top,
          hangs: tag.top - board.top,
          isWhole: thing.left >= outer.left - 1 && thing.right <= outer.right + 1,
          reaches: board.left <= outer.left && board.right >= outer.right,
        };
      });
    });
    for (const { name, stands, hangs, isWhole, reaches } of found) {
      expect(stands, `${name} stands on its board at ${width}`).toBeGreaterThan(0);
      expect(stands, `${name} stands on its board at ${width}`).toBeLessThan(6);
      expect(hangs, `the tag of ${name} hangs from it at ${width}`).toBeGreaterThan(4);
      expect(isWhole, `${name} is whole at ${width}`).toBe(true);
      expect(reaches, `the board of ${name} runs through at ${width}`).toBe(true);
    }
    const heights = Object.fromEntries(found.map(({ name, height }) => [name, height]));
    expect(heights["Floor lamp"]).toBeGreaterThan(heights["Reading lamp"] as number);
    expect(heights["Reading lamp"]).toBeGreaterThan(heights["Stoneware mug"] as number);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
});

test("a press anywhere on an item opens its link", async ({ page }) => {
  await openPiece(page, { id: "goods-shelf", show: "goods-shelf-basic" });
  const thing = page.locator("[data-slot=goods-shelf-thing]").nth(1);
  await thing.click();
  await expect(page).toHaveURL(/#bottle$/);
});
