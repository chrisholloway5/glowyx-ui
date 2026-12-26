import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const open = (page: Page, props?: Readonly<Record<string, unknown>>) =>
  openPiece(page, { id: "not-found-page", show: "block" }, { props });
const search = (page: Page) => page.getByRole("searchbox");
const topOf = async (page: Page) => (await search(page).boundingBox())?.y ?? 0;

for (const width of [320, 1280]) {
  test(`keeps the search where it is, whether it has a guess or not, at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    await expect(page.getByRole("link", { name: "Print the day plan" })).toHaveCount(2);
    const withGuess = await topOf(page);
    await open(page, { address: "/xq/zzkw" });
    await expect(page.getByText("The address has a typing mistake")).toBeVisible();
    expect(await topOf(page)).toBeCloseTo(withGuess, 0);
  });
}

test("cuts a long address in the middle, and stays as wide as the window @engines", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page, { address: `/${"abcdefgh-".repeat(34)}end` });
  const chip = page.locator("code");
  await expect(chip).toBeVisible();
  const box = await chip.boundingBox();
  expect(box?.width).toBeLessThanOrEqual(320);
  expect(box?.height).toBe(32);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("shows the way back when the page before is one of this site @engines", async ({ page }) => {
  await open(page, { look: "plain" });
  await expect(page.getByRole("link", { name: "To the start page" })).toBeVisible();
  const first = page.url();
  await open(page, { look: "plain", code: "Nothing here" });
  expect(page.url()).not.toBe(first);
  await page.getByRole("button", { name: "Back to the page before" }).click();
  await expect(page).toHaveURL(first);
});

test("asks the search with Enter, and asks nothing with an empty field @engines", async ({
  page,
}) => {
  await open(page, { search: { action: "/search", name: "q" } });
  await search(page).press("Enter");
  await expect(search(page)).toBeFocused();
  await search(page).fill("day plan");
  await search(page).press("Enter");
  await expect(page).toHaveURL(/\/search\?q=day\+plan$/);
});

test("leaves no page alone in a row, however many there are", async ({ page }) => {
  for (const width of [768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const count of [2, 3, 4, 5, 6, 7, 8, 10]) {
      const popular = Array.from({ length: count }, (_, at) => ({
        title: `Page ${at}`,
        href: `/${at}`,
      }));
      await open(page, { popular });
      const rows = await page
        .getByRole("listitem")
        .filter({ hasText: /^Page \d$/ })
        .evaluateAll((all) => {
          const byTop = new Map<number, number>();
          for (const one of all) {
            const { top, width: wide } = one.getBoundingClientRect();
            byTop.set(Math.round(top), (byTop.get(Math.round(top)) ?? 0) + wide);
          }
          return [...byTop.values()];
        });
      const [first = 0] = rows;
      expect(rows.at(-1), `${count} at ${width} px`).toBeGreaterThan(first * 0.6);
    }
  }
});
