import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "features-grid", show: "block" };

const features = (count: number, long = -1) =>
  Array.from({ length: count }, (_, at) => ({
    icon: "•",
    title: at === long ? "A name of nearly forty letters, on two lines" : `Name ${at + 1}`,
    description: "One line.",
    link: { label: `More about ${at + 1}`, href: "#more" },
  }));

/** How many features stand in each row, from the top. */
const rows = (page: Page) =>
  page.locator("section li").evaluateAll((items) => {
    const tops = items.map((item) => Math.round(item.getBoundingClientRect().top));
    return [...new Set(tops)].map((top) => tops.filter((other) => other === top).length);
  });

test("lays three to nine features out in full rows, from the start", async ({ page }) => {
  const wide: Record<number, number[]> = {
    3: [3],
    4: [2, 2],
    5: [3, 2],
    6: [3, 3],
    7: [3, 3, 1],
    9: [3, 3, 3],
  };
  for (const [count, expected] of Object.entries(wide)) {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openPiece(page, show, { props: { features: features(Number(count)) } });
    expect(await rows(page), `${count} on a wide page`).toEqual(expected);
    await page.setViewportSize({ width: 390, height: 800 });
    expect(await rows(page), `${count} on a phone`).toEqual(Array(Number(count)).fill(1));
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show, { props: { features: features(6), head: "beside" } });
  expect(await rows(page), "beside the heading").toEqual([2, 2, 2]);
});

test("keeps texts and links level beside a name of two lines", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const look of ["lines", "cards"]) {
    await openPiece(page, show, { props: { look, features: features(6, 1) } });
    for (const part of ["p", "a"]) {
      const tops = await page
        .locator(`section li ${part}`)
        .evaluateAll((all) => all.map((one) => Math.round(one.getBoundingClientRect().top)));
      expect(new Set(tops.slice(0, 3)).size, `${part} of the first row, ${look}`).toBe(1);
      expect(new Set(tops.slice(3)).size, `${part} of the second row, ${look}`).toBe(1);
    }
  }
});

test("draws one hairline over the whole of each row, full or not", { tag: "@engines" }, async ({
  page,
}) => {
  for (const dir of [undefined, "rtl"] as const) {
    await openPiece(page, show, { dir, props: { features: features(5) } });
    for (const [width, drawn] of [
      [1280, 2],
      [800, 3],
      [390, 5],
    ] as const) {
      await page.setViewportSize({ width, height: 800 });
      const { room, lines } = await page.locator("section ul").evaluate((list) => ({
        room: list.getBoundingClientRect().width,
        lines: [...list.children]
          .map((item) => getComputedStyle(item, "::before"))
          .filter(({ display }) => display !== "none")
          .map((line) => Number.parseFloat(line.width)),
      }));
      expect(lines, `at ${width}`).toHaveLength(drawn);
      for (const line of lines) expect(Math.abs(line - room)).toBeLessThan(1);
    }
  }
});

test("keeps the heading in sight beside its features", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await openPiece(page, show, { props: { head: "beside", features: features(9) } });
  await page.evaluate(() => scrollTo(0, 400));
  await expect
    .poll(() =>
      page.locator("section h2").evaluate((title) => Math.round(title.getBoundingClientRect().top)),
    )
    .toBe(32);
});
