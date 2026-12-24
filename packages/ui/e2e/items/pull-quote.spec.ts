import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/pull-quote.fixture");
const everywhere = { tag: "@engines" };

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
}

/** Where a column and what stands in it are, from the column's corner. */
const boxes = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((column) => {
    const from = column.getBoundingClientRect();
    const box = (rect: DOMRect): Box => ({
      left: rect.left - from.left,
      right: rect.right - from.left,
      top: rect.top - from.top,
      bottom: rect.bottom - from.top,
      width: rect.width,
    });
    const range = document.createRange();
    range.selectNodeContents(column.lastElementChild ?? column);
    return {
      quotes: [...column.querySelectorAll("[data-slot=pull-quote]")].map((quote) =>
        box(quote.getBoundingClientRect()),
      ),
      lines: [...range.getClientRects()].map(box),
    };
  });

test(
  "text flows around a quote, and two in a row stand below each other",
  everywhere,
  async ({ page }) => {
    await open(page);
    for (const [id, first, second] of [
      ["roomy", "right", "left"],
      ["rtl", "left", "right"],
    ] as const) {
      const { quotes, lines } = await boxes(page, id);
      const [end, start] = quotes as [Box, Box];
      const edge = { left: 0, right: 700 };
      expect(end[first]).toBeCloseTo(edge[first], 0);
      expect(start[second]).toBeCloseTo(edge[second], 0);
      expect(start.top).toBeGreaterThanOrEqual(end.bottom);
      // Beside the second one: a line that keeps 28 characters of 16px text, and doesn't touch the quote.
      const beside = lines.find(({ top }) => top > start.top && top < start.bottom - 4) as Box;
      expect(beside.width).toBeGreaterThan(28 * 8);
      const apart = second === "left" ? beside.left - start.right : start.left - beside.right;
      expect(apart).toBeGreaterThan(16);
    }
  },
);

test("in a column under 40rem it stands across it", everywhere, async ({ page }) => {
  await open(page);
  const { quotes, lines } = await boxes(page, "narrow");
  for (const quote of quotes) expect(quote.width).toBeCloseTo(600, 0);
  expect(lines[0]?.top).toBeGreaterThan(quotes[1]?.bottom ?? Number.POSITIVE_INFINITY);
});

test("a wide one reaches out as far as there is room", everywhere, async ({ page }) => {
  await open(page);
  expect((await boxes(page, "middle")).quotes[0]).toMatchObject({ left: -80, width: 560 });
  expect((await boxes(page, "tight")).quotes[0]).toMatchObject({ left: 0, width: 620 });
});

test("selecting the article leaves a repeated sentence out, and Tab passes a link in it", async ({
  page,
}) => {
  await open(page);
  const copied = await page.getByTestId("roomy").evaluate((article) => {
    getSelection()?.selectAllChildren(article);
    return getSelection()?.toString();
  });
  expect(copied).toContain("First.");
  expect(copied).toContain("Last.");
  expect(copied).not.toContain("We bake less now");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "After" })).toBeFocused();
});
