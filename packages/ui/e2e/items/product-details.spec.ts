import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "product-details", show: "block" };
const more = (page: Page) => page.getByRole("button", { name: /^Show all/ });

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("on a phone each long part shows its first lines and a button that names it", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  const measures = page.getByRole("button", { name: "Show all Measures" });
  await expect(measures).toBeVisible();
  const list = page.locator("[data-slot=show-more-content]", { hasText: "Sleeve" });
  const folded = (await list.boundingBox())?.height ?? 0;
  expect(folded).toBeLessThan(130);
  // The first fact is wholly in sight.
  const value = await page.getByText("104 cm").boundingBox();
  const box = await list.boundingBox();
  expect((value?.y ?? 0) + (value?.height ?? 0)).toBeLessThan((box?.y ?? 0) + folded);
  await measures.click();
  await expect.poll(async () => (await list.boundingBox())?.height ?? 0).toBeGreaterThan(folded);
  // Two lines are no reason for a button.
  await expect(page.getByRole("button", { name: "Show all To download" })).toHaveCount(0);
});

test("from a tablet on nothing folds, in no look", async ({ page }) => {
  for (const look of ["columns", "sheet"])
    for (const width of [768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await openPiece(page, show, { props: { look } });
      await expect(page.getByRole("heading", { name: "Care" })).toBeVisible();
      await expect(more(page)).toHaveCount(0);
      const cut = await page
        .locator("[data-slot=show-more-content]")
        .evaluateAll((parts) => parts.filter((it) => it.scrollHeight > it.clientHeight + 1).length);
      expect(cut).toBe(0);
    }
});

test("what is folded opens when the browser goes to it, as its search does", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  await expect(page.getByRole("button", { name: "Show all Material" })).toBeVisible();
  await page.getByText("Taped by hand").evaluate((text) => text.scrollIntoView());
  await expect(page.getByRole("button", { name: "Show less Material" })).toBeVisible();
  await expect(page.getByText("Taped by hand")).toBeInViewport();
});

test("an article number without a space breaks, and moves nothing out of the page", {
  tag: "@engines",
}, async ({ page }) => {
  const facts = [
    {
      label: "Donaudampfschifffahrtsgesellschaft",
      value: "MW-1042-RC-000000000000000000000000000",
    },
  ];
  for (const look of ["columns", "sheet", "folded"])
    for (const width of [320, 1000]) {
      await page.setViewportSize({ width, height: 800 });
      await openPiece(page, show, { props: { look, groups: [{ title: "Origin", facts }] } });
      await expect(page.getByRole("heading", { name: /^Origin/ })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0);
    }
});
