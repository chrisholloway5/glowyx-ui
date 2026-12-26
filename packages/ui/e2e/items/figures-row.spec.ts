import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "figures-row", show: "block" };

const names = ["Jobs finished", "Average time until a job is done", "Income", "D", "E", "F"];
const some = (count: number, more: object = {}) =>
  Array.from({ length: count }, (_, at) => ({
    id: `f${at}`,
    name: names[at],
    value: 1200 + at,
    before: 1100,
    trend: [1, 3, 2, 4],
    ...more,
  }));

interface Tile {
  x: number;
  y: number;
  right: number;
  /** Where its figure stands. */
  line: number;
}

const tilesOf = (page: Page) =>
  page.locator("ul > li").evaluateAll((all) =>
    all.map((one): Tile => {
      const { x, y, right } = one.getBoundingClientRect();
      const figure = one.querySelector("[data-slot=stat-value]") as HTMLElement;
      return { x, y, right, line: figure.getBoundingClientRect().bottom };
    }),
  );

for (const width of [620, 768, 1024, 1280, 1440]) {
  test(`every row of tiles is full and has its figures on one line at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const main of [undefined, "f0"]) {
      for (const count of [3, 4, 5, 6]) {
        await openPiece(page, show, { props: { figures: some(count), main } });
        const list = await page.locator("ul").boundingBox();
        const tiles = await tilesOf(page);
        const rows = new Map<number, Tile[]>();
        for (const tile of tiles) {
          const y = Math.round(tile.y);
          rows.set(y, [...(rows.get(y) ?? []), tile]);
        }
        const told = `${count} at ${width} px${main ? " with a main one" : ""}`;
        for (const row of rows.values()) {
          const end = Math.max(...row.map(({ right }) => right));
          expect(Math.abs(end - (list?.x ?? 0) - (list?.width ?? 0)), told).toBeLessThan(1.5);
          const lines = row.map(({ line }) => Math.round(line));
          expect(Math.max(...lines) - Math.min(...lines), told).toBeLessThanOrEqual(1);
          // The main one may have a row of its own, any other has company.
          if (!main || row[0] !== tiles[0]) expect(row.length, told).toBeGreaterThan(1);
        }
      }
    }
  });
}

test("on a phone four of them leave more than half of the window to what follows", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPiece(page, show);
  const list = await page.locator("ul").boundingBox();
  expect(list?.height ?? 999).toBeLessThan(330);
  const tiles = await tilesOf(page);
  expect(new Set(tiles.map(({ x }) => x)).size).toBe(1);
});

test("a figure of eleven digits stays in its tile", async ({ page }) => {
  const format = { style: "currency", currency: "EUR", maximumFractionDigits: 0 };
  for (const width of [220, 320, 390, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const count of [4, 5, 6]) {
      await openPiece(page, show, {
        props: { figures: some(count, { value: 12_345_678_901, before: 11_345_678_901, format }) },
      });
      const over = await page.locator("[data-slot=stat-figure]").evaluateAll((all) =>
        all.map((one) => {
          const range = document.createRange();
          range.selectNodeContents(one);
          return range.getBoundingClientRect().width - one.getBoundingClientRect().width;
        }),
      );
      expect(Math.max(...over), `${count} at ${width} px`).toBeLessThanOrEqual(1);
    }
  }
});

test("the whole tile opens it, and is one stop for the Tab key", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 1024, height: 700 });
  await openPiece(page, show);
  const tile = page.getByRole("group", { name: "Income" });
  const box = await tile.boundingBox();
  if (!box) throw new Error("no tile");
  // Beside its line, far from its name.
  await page.mouse.click(box.x + box.width - 40, box.y + box.height - 6);
  await expect(page).toHaveURL(/#income$/);
  // It is one stop: from its name the next one is that of the next tile.
  // Safari's Tab leaves links out unless people set it otherwise, and no key reaches one in Playwright's WebKit.
  if (browserName === "webkit") return;
  await page.getByRole("link", { name: "Income" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Average time to finish" })).toBeFocused();
});

test("nothing moves when the figures come", async ({ page }) => {
  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await openPiece(page, show, { props: { loading: true } });
    await page.waitForTimeout(400);
    const heights = () =>
      page
        .locator("ul > li")
        .evaluateAll((all) => all.map((one) => Math.round(one.getBoundingClientRect().height)));
    const before = await heights();
    await openPiece(page, show);
    const after = await heights();
    after.forEach((height, at) => {
      expect(Math.abs(height - (before[at] ?? 0)), `${width} px`).toBeLessThanOrEqual(2);
    });
  }
});
