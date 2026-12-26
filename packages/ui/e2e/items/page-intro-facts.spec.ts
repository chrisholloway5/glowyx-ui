import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const piece = { id: "page-intro-facts", show: "block" };

test("keeps a term beside the first line of its value, in one column for all", {
  tag: "@engines",
}, async ({ page }) => {
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await openPiece(page, piece, {
      props: {
        facts: [
          { term: "Client", value: "The harbour office" },
          { term: "People who drew and built it", value: ["Ida", "Tomas", "Noor"] },
          {
            term: "Year",
            value: "A year that takes more than one line on any phone, and here too",
          },
        ],
      },
    });
    const pairs = await page.locator("dl > div").evaluateAll((all) =>
      all.map((pair) => {
        const [term, value] = [pair.querySelector("dt"), pair.querySelector("dd")].map((el) => {
          const range = document.createRange();
          if (el) range.selectNodeContents(el);
          return range.getClientRects()[0] ?? new DOMRect();
        });
        return {
          start: Math.round(value?.left ?? 0),
          apart: Math.abs((term?.bottom ?? 0) - (value?.bottom ?? 0)),
        };
      }),
    );
    expect(new Set(pairs.map(({ start }) => start)).size, `${width} px`).toBe(1);
    for (const { apart } of pairs) expect(apart, `${width} px`).toBeLessThan(5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test("has the picture before the facts on a phone, and after them on a tablet", async ({
  page,
}) => {
  for (const [width, first] of [
    [390, "picture"],
    [800, "facts"],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await openPiece(page, piece);
    const [picture, facts] = await Promise.all([
      page.locator("section svg[data-scene]").boundingBox(),
      page.locator("dl").boundingBox(),
    ]);
    expect((picture?.y ?? 0) < (facts?.y ?? 0) ? "picture" : "facts").toBe(first);
  }
});
