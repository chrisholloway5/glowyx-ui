import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "site-header-menus", show: "block" };
const words = ["Product", "Who it's for", "Prices", "Journal"];

test("has every page at every width: in the bar, under More or in the sheet", async ({ page }) => {
  await openPiece(page, show);
  const header = page.locator("header");
  const menu = header.getByRole("button", { name: "Menu" });
  for (const width of [320, 640, 767]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(menu, `${width}`).toBeVisible();
  }
  for (const width of [768, 860, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(menu, `${width}`).toBeHidden();
    await expect(header.getByRole("link", { name: "Sign in" }), `${width}`).toBeVisible();
    // How many fit is up to the font.
    await expect
      .poll(async () => {
        const shown = await header.locator("nav > ul > li:visible").allInnerTexts();
        const more = shown.some((word) => word.trim() === "More");
        const inBar = shown.filter((word) => words.includes(word.trim()));
        const under = more
          ? await page.locator("[data-slot=navigation-menu-more-item]").count()
          : 0;
        return inBar.length + under;
      }, `${width}`)
      .toBe(words.length);
    expect((await header.boundingBox())?.height, `${width}`).toBeLessThan(80);
  }
});

test("keeps an open panel inside a tablet's window", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 800 });
  await openPiece(page, show);
  const panel = page.locator("[data-slot=navigation-menu-popup]");
  await page.getByRole("button", { name: "Product" }).click();
  await expect(panel.getByRole("link", { name: "Board" })).toBeVisible();
  await expect
    .poll(async () => {
      const box = await panel.boundingBox();
      return box && box.x >= 0 && box.x + box.width <= 768;
    })
    .toBe(true);
});

test("holds the same pages in a phone's sheet", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  const links = (root: string) =>
    page.locator(`${root} a[href^="#"]`).evaluateAll((all) =>
      all
        .map((link) => link.getAttribute("href"))
        .filter((href, at, every) => every.indexOf(href) === at)
        .sort(),
    );
  // The bar has them all, out of sight.
  const all = await links("body");
  await page.getByRole("button", { name: "Menu" }).click();
  const sheet = page.getByRole("dialog");
  for (const group of ["Product", "Who it's for"]) {
    await sheet.getByRole("button", { name: group }).click();
  }
  await expect(sheet.getByRole("link", { name: "Compare all four" })).toBeVisible();
  expect(await links("[role=dialog]")).toEqual(all);
});
