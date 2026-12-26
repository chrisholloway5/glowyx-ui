import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/goods-shelf.fixture");

test("boards run through, things stand on them, and their sizes hold at every width", async ({
  page,
}) => {
  await openPage(page);
  const list = page.getByRole("list", { name: "Goods" });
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
    expect(heights["Reading lamp"]).toBeGreaterThan(heights.Mug as number);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
});

test("a press anywhere on an item opens its link", async ({ page }) => {
  await openPage(page);
  const thing = page.locator("[data-slot=goods-shelf-thing]").nth(1);
  await thing.click();
  await expect(page).toHaveURL(/#lamp$/);
});

test("spread over whole boards, no thing stands alone on the last one", async ({ page }) => {
  await openPage(page);
  for (const width of [320, 500, 640, 768, 900, 1024, 1280, 1600]) {
    await page.setViewportSize({ width, height: 900 });
    for (const count of [2, 4, 5, 6, 7]) {
      const boards = await page.getByRole("list", { name: `Spread ${count}` }).evaluate((ul) => {
        const rows = new Map<number, number>();
        for (const board of ul.querySelectorAll("[data-slot=goods-shelf-board]")) {
          const top = Math.round(board.getBoundingClientRect().top);
          rows.set(top, (rows.get(top) ?? 0) + 1);
        }
        return [...rows.values()];
      });
      // With room for two columns and an odd number, one has to stand alone.
      if (Math.max(...boards) > 2) expect(boards.at(-1), `${count} at ${width}`).toBeGreaterThan(1);
      if (width >= 1280) expect(boards, `${count} at ${width}`).toHaveLength(count === 7 ? 2 : 1);
    }
  }
});
