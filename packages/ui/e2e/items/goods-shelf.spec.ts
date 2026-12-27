import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/goods-shelf.fixture");

/** A window and the size of its text, which many people set to twice what it was. */
async function setSizes(page: Page, width: number, text = 100) {
  await page.setViewportSize({ width, height: 900 });
  await page.evaluate((text) => {
    document.documentElement.style.fontSize = `${text}%`;
  }, text);
}

test("boards run through, things stand on them, and their sizes hold at every width", async ({
  page,
}) => {
  await openPage(page);
  const list = page.getByRole("list", { name: "Goods" });
  for (const [width, text] of [
    [320, 100],
    [320, 200],
    [768, 100],
    [768, 200],
    [1280, 100],
  ] as const) {
    await setSizes(page, width, text);
    const where = `${width} px with ${text} % text`;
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
      expect(stands, `${name} stands on its board at ${where}`).toBeGreaterThan(0);
      expect(stands, `${name} stands on its board at ${where}`).toBeLessThan((6 * text) / 100);
      expect(hangs, `the tag of ${name} hangs from it at ${where}`).toBeGreaterThan(4);
      expect(isWhole, `${name} is whole at ${where}`).toBe(true);
      expect(reaches, `the board of ${name} runs through at ${where}`).toBe(true);
    }
    const heights = Object.fromEntries(found.map(({ name, height }) => [name, height]));
    expect(heights["Floor lamp"]).toBeGreaterThan(heights["Reading lamp"] as number);
    expect(heights["Reading lamp"]).toBeGreaterThan(heights.Mug as number);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
  }
});

// Two on a board, so that the next one lies below the tags of the first, and one below the other.
for (const [width, text] of [
  [360, 100],
  [320, 200],
] as const) {
  test(`a press anywhere on an item opens its link at ${width} px with ${text} % text`, {
    tag: "@engines",
  }, async ({ page }) => {
    await openPage(page);
    const list = page.getByRole("list", { name: "Goods" });
    await setSizes(page, width, text);
    for (const [at, address] of (
      ["lamp", "lamp", "bicycle", "mug", "bowl", "plant", "bottle"] as const
    ).entries()) {
      const item = list.getByRole("listitem").nth(at);
      // Two of them are lamps, and one after the other they would open the same.
      const link = `${address}-${at}`;
      await item.getByRole("link").evaluate((a, hash) => a.setAttribute("href", hash), `#${link}`);
      for (const part of ["good", "thing", "board", "tag", "pin"]) {
        await page.evaluate(() => history.replaceState(null, "", "#none"));
        const { x, y } = await item.evaluate((li, part) => {
          li.querySelector(`[data-slot=goods-shelf-${part}]`)?.scrollIntoView({ block: "center" });
          const area = li.querySelector("[data-slot=goods-shelf-area]")?.getBoundingClientRect();
          const box = li.querySelector(`[data-slot=goods-shelf-${part}]`)?.getBoundingClientRect();
          if (!area || !box) throw new Error(`No ${part}`);
          // The board is longer than the item, and above the thing there is nothing but the wall.
          if (part === "board") return { x: area.left + 4, y: box.top + box.height / 2 };
          if (part === "good") return { x: box.left + 4, y: box.top + 4 };
          return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
        }, part);
        // Not `click()` of the part: the link lies over all of them, and that is what is tried here.
        await page.mouse.click(x, y);
        await expect(page, `the ${part} of ${link}`).toHaveURL(new RegExp(`#${link}$`));
      }
    }
  });
}

test("spread over whole boards, a thing stands alone only where it has to", async ({ page }) => {
  await openPage(page);
  for (const width of [320, 500, 640, 768, 900, 1024, 1280, 1600]) {
    await page.setViewportSize({ width, height: 900 });
    for (const count of [2, 4, 5, 6, 7, 10]) {
      const boards = await page.getByRole("list", { name: `Spread ${count}` }).evaluate((ul) => {
        const rows = new Map<number, number>();
        for (const board of ul.querySelectorAll("[data-slot=goods-shelf-board]")) {
          const top = Math.round(board.getBoundingClientRect().top);
          rows.set(top, (rows.get(top) ?? 0) + 1);
        }
        return [...rows.values()];
      });
      const columns = Math.max(...boards);
      const others = Array.from({ length: columns - 1 }, (_, at) => at + 2);
      const what = `${count} at ${width}: ${boards.join(" + ")}`;
      expect(columns, what).toBeGreaterThan(1);
      if (boards.length > 1 && others.some((each) => count % each !== 1))
        expect(boards.at(-1), what).toBeGreaterThan(1);
      const known = {
        "7 at 640": "3 + 3 + 1",
        "7 at 1280": "4 + 3",
        "10 at 640": "2 + 2 + 2 + 2 + 2",
      };
      const planned = known[`${count} at ${width}` as keyof typeof known];
      if (planned) expect(boards.join(" + "), what).toBe(planned);
      if (width >= 1280 && count < 7) expect(boards, what).toHaveLength(1);
    }
  }
});
