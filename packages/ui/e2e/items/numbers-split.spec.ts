import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const tag = "@engines";
const open = (page: Page, props?: Readonly<Record<string, unknown>>) =>
  openPiece(page, { id: "numbers-split", show: "block" }, { props });

/** The rows of figures: in each, where the labels, the sentences and the numbers stand. */
const figures = (page: Page) =>
  page.locator("dl > div").evaluateAll((all) =>
    all.map((figure) => {
      const [number, words] = Array.from(figure.querySelectorAll("dd"));
      const top = (one: Element | null | undefined) =>
        Math.round(one?.getBoundingClientRect().top ?? 0);
      return {
        row: top(figure),
        label: top(figure.querySelector("dt")),
        words: top(words),
        number,
      };
    }),
  );

test("what stands side by side begins on one line, however long the labels are", {
  tag,
}, async ({ page }) => {
  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    const [, ...pairs] = await figures(page);
    expect(pairs).toHaveLength(4);
    for (const at of [0, 2]) {
      const [one, other] = [pairs[at], pairs[at + 1]];
      expect(one?.row, `${width} px`).toBe(other?.row);
      expect(one?.label, `${width} px`).toBe(other?.label);
      expect(one?.words, `${width} px`).toBe(other?.words);
    }
  }
});

test("the second part begins at the sixth of twelve columns, as in Services List and Statement Hero", {
  tag,
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  const title = await page.getByRole("heading", { level: 2 }).boundingBox();
  const other = await page.locator("dl").boundingBox();
  // Twelve columns of 1152 px, with 32 between them.
  expect((other?.x ?? 0) - (title?.x ?? 0)).toBeCloseTo((5 * (1152 + 32)) / 12, 0);
});

test("the last figures bring no space of their own to the section's end", async ({ page }) => {
  for (const width of [300, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    const room = await page.locator("dl").evaluate((list) => {
      const last = Math.max(
        ...Array.from(list.querySelectorAll("dd"), (one) => one.getBoundingClientRect().bottom),
      );
      return list.getBoundingClientRect().bottom - last;
    });
    expect(room, `${width} px`).toBeLessThan(1);
  }
});

test("no number is cut or wider than its place", { tag }, async ({ page }) => {
  const money = { style: "currency", currency: "EUR" };
  const long = [12345678901, 98765432109, 5].map((value) => ({
    label: `${value}`,
    value,
    format: money,
  }));
  for (const props of [undefined, { figures: long }, { figures: long.slice(0, 2) }]) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, props);
    for (const width of [220, 320, 345, 390, 700, 1000, 1100, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const faults = await page.locator("dl dd:has(bdi)").evaluateAll((all) =>
        all.flatMap((one) => {
          const range = document.createRange();
          range.selectNodeContents(one);
          const { width, height } = range.getBoundingClientRect();
          const size = Number.parseFloat(getComputedStyle(one).fontSize);
          const isWide = width > one.clientWidth + 1;
          return isWide || height > size * 1.9 ? [`${one.textContent}: ${width} by ${height}`] : [];
        }),
      );
      expect(faults, `${width} px`).toEqual([]);
    }
  }
});
