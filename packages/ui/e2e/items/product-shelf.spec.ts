import { expect, type Page, test } from "@playwright/test";
import { sampleProducts } from "../../src/lib/shop-data.js";
import { openPiece } from "./page.js";

const show = { id: "product-shelf", show: "block" };
const products = sampleProducts.slice(0, 9);
const row = (page: Page) => page.getByRole("list");
const on = (page: Page) => page.getByRole("button", { name: /^On / });
const back = (page: Page) => page.getByRole("button", { name: /^Back / });

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("Tab brings each card into sight, though most of them are cut off at first", {
  tag: "@engines",
}, async ({ page, browserName }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show, { props: { products, more: null } });
  const links = row(page).getByRole("link");
  await expect(links).toHaveCount(products.length);
  await links.first().focus();
  for (const [at, { name }] of products.entries()) {
    const link = links.nth(at);
    await expect(link).toBeFocused();
    await expect(link).toHaveText(name);
    await expect
      .poll(
        () =>
          link.evaluate((link) => {
            const card = link.closest("li")?.getBoundingClientRect();
            return !!card && card.left >= 0 && card.right <= innerWidth;
          }),
        { message: `${name} is wholly in sight` },
      )
      .toBe(true);
    // Safari's Tab passes by links unless it is told otherwise.
    if (browserName !== "webkit") await page.keyboard.press("Tab");
    else if (at < products.length - 1) await links.nth(at + 1).focus();
  }
});

test("three products show no arrows, and the row begins where it does with them", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const begin = async (count: number) => {
    await openPiece(page, show, { props: { products: products.slice(0, count) } });
    await expect(row(page).getByRole("link")).toHaveCount(count);
    const box = await row(page).boundingBox();
    return box && Math.round(box.y);
  };
  const withArrows = await begin(9);
  await expect(on(page)).toBeVisible();
  await expect(back(page)).toHaveAttribute("aria-disabled", "true");
  expect(await begin(3)).toBe(withArrows);
  await expect(on(page)).toBeHidden();
  await expect(back(page)).toBeHidden();
});

for (const dir of ["ltr", "rtl"] as const)
  test(`the arrows stand and move the way one reads, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    await openPiece(page, show, { ...(dir === "rtl" && { dir }), props: { products } });
    const way = dir === "rtl" ? -1 : 1;
    const [first, second] = [await back(page).boundingBox(), await on(page).boundingBox()];
    expect(Math.sign((second?.x ?? 0) - (first?.x ?? 0))).toBe(way);
    await on(page).click();
    await expect
      .poll(() => row(page).evaluate((list) => Math.sign(Math.round(list.scrollLeft))))
      .toBe(way);
    await back(page).click();
    await expect.poll(() => row(page).evaluate((list) => Math.round(list.scrollLeft))).toBe(0);
  });

test("on a board nothing is out of sight, on a phone either", async ({ page }) => {
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await openPiece(page, show, { props: { look: "board" } });
    const boxes = await row(page)
      .getByRole("listitem")
      .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().toJSON()));
    expect(boxes.length).toBe(6);
    for (const { left, right } of boxes) {
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(width);
    }
  }
});
