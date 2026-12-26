import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const show = { id: "site-footer-directory", show: "block" };
const groups = "footer nav > div";

test("breaks no group over two columns, and goes down each column", async ({ page }) => {
  await openPiece(page, show);
  for (const [width, columns] of [
    [1440, 5],
    [768, 3],
    [390, 1],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    const places = await page.locator(groups).evaluateAll((all) =>
      all.map((group) => {
        const pieces = group.getClientRects();
        return { pieces: pieces.length, left: Math.round(pieces[0]?.left ?? 0) };
      }),
    );
    expect(
      places.every(({ pieces }) => pieces === 1),
      `${width}`,
    ).toBe(true);
    const lefts = places.map(({ left }) => left);
    expect(new Set(lefts).size, `${width}`).toBe(columns);
    expect(lefts, `${width}`).toEqual([...lefts].sort((a, b) => a - b));
  }
});

for (const width of [390, 1280]) {
  test(`keeps the field where it is while people type, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await openPiece(page, show);
    const field = page.getByRole("searchbox");
    await page.evaluate(() => scrollTo(0, 1e6));
    await field.scrollIntoViewIfNeeded();
    await field.focus();
    const before = await field.boundingBox();
    await field.pressSequentially("bin");
    await expect(page.locator("footer nav a").first()).toHaveText("Which bin, which day");
    await field.pressSequentially("zz");
    await expect(page.getByText("None of these pages")).toBeVisible();
    expect((await field.boundingBox())?.y).toBeCloseTo(before?.y ?? 0, 0);
  });
}

test("opens what it found on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  const allotments = page.getByRole("link", { name: "Allotments" });
  await expect(allotments).toBeHidden();
  await page.getByRole("searchbox").fill("allot");
  await expect(allotments).toBeVisible();
});

test("without scripts has every group open on a phone, and no field that does nothing", async ({
  browser,
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  const still = await withoutScripts(browser, page);
  await expect(still.getByRole("link", { name: "Allotments" })).toBeVisible();
  await expect(still.locator("footer nav button:visible")).toHaveCount(0);
  await expect(still.getByRole("searchbox")).toBeHidden();
  await still.context().close();
});
