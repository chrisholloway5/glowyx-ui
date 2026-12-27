import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "category-tiles", show: "block" };
const some = (count: number) =>
  Array.from({ length: count }, (_, at) => ({
    name: `Department ${at + 1}`,
    href: `/c/${at + 1}`,
    count: at,
  }));

test.use({ contextOptions: { reducedMotion: "reduce" } });

/** The rows of the grid: how wide its tiles are together, and the heights of their pictures. */
const rows = (page: Page) =>
  page.getByRole("list").evaluate((list) => {
    const { left, right } = list.getBoundingClientRect();
    const found = new Map<number, { begins: number; ends: number; heights: Set<number> }>();
    for (const item of list.children) {
      const box = item.getBoundingClientRect();
      const picture = item.querySelector("[data-part=picture]")?.getBoundingClientRect();
      const row = found.get(Math.round(box.top)) ?? { begins: 1e9, ends: 0, heights: new Set() };
      row.begins = Math.min(row.begins, Math.round(box.left - left));
      row.ends = Math.max(row.ends, Math.round(box.right - left));
      row.heights.add(Math.round((picture?.height ?? 0) / 4));
      found.set(Math.round(box.top), row);
    }
    return {
      width: Math.round(right - left),
      rows: [...found.values()].map(({ heights, ...row }) => ({ ...row, heights: heights.size })),
    };
  });

for (const width of [360, 800, 1280])
  test(`one to twelve departments leave no hole at ${width} px, and pictures of a row are equally high`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width, height: 900 });
    for (let count = 1; count <= 12; count++) {
      await openPiece(page, show, { props: { categories: some(count), more: null } });
      await expect(page.getByRole("listitem")).toHaveCount(count);
      const grid = await rows(page);
      for (const row of grid.rows) {
        expect(row.begins, `${count} departments`).toBe(0);
        expect(Math.abs(row.ends - grid.width), `${count} departments`).toBeLessThanOrEqual(1);
        expect(row.heights, `${count} departments`).toBe(1);
      }
    }
  });

test("a long name breaks beside a short one, and a press beside the words still leads on", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  const long = "Donaudampfschifffahrtsgesellschaftsmützen";
  await openPiece(page, show, {
    props: { categories: [{ name: long, href: "#hats" }, ...some(3)], more: null },
  });
  const link = page.getByRole("link", { name: long });
  const box = await link.boundingBox();
  expect(box?.x).toBeGreaterThanOrEqual(0);
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(160);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  // The picture is a part of the link.
  await page.mouse.click((box?.x ?? 0) + 20, (box?.y ?? 0) + 20);
  await expect.poll(() => new URL(page.url()).hash).toBe("#hats");
});

test("Tab goes through a row of many departments and brings each into sight", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show, { props: { look: "row", categories: some(9), more: null } });
  const links = page.getByRole("list").getByRole("link");
  await links.first().focus();
  for (let at = 0; at < 9; at++) {
    const link = links.nth(at);
    await expect(link).toBeFocused();
    await expect
      .poll(() =>
        link.evaluate((link) => {
          const { left, right } = link.getBoundingClientRect();
          return left >= 0 && right <= innerWidth;
        }),
      )
      .toBe(true);
    // Safari's Tab passes by links unless it is told otherwise.
    if (browserName !== "webkit") await page.keyboard.press("Tab");
    else if (at < 8) await links.nth(at + 1).focus();
  }
});
