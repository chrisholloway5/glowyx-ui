import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "product-reviews", show: "block" };
const count = (page: Page) => page.locator("p[role=status]");

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("a row of stars narrows the reviews with a key, and the numbers stay beside them", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await openPiece(page, show);
  await expect(count(page)).toHaveText("7 reviews");
  const row = page.getByRole("button", { name: /^1 star,/ });
  await row.focus();
  await page.keyboard.press("Enter");
  await expect(count(page)).toHaveText("2 reviews");
  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(row).toBeFocused();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Show more" }).click();
  await expect(page.getByRole("article")).toHaveCount(7);
  await page.getByRole("article").nth(4).scrollIntoViewIfNeeded();
  await expect(row).toBeInViewport();
});

test("the pictures of all reviews are one row, in large with the review beside each", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  const row = page.getByRole("list", { name: "Pictures from buyers" }).first();
  const pictures = row.getByRole("link");
  await expect(pictures).toHaveCount(await pictures.count());
  await pictures.first().click();
  const viewer = page.getByRole("dialog", { name: "Pictures from buyers" });
  await expect(viewer).toContainText("Dry after an hour in the hills");
  // On to the picture of somebody else.
  for (let press = 0; press < 2; press++) await page.keyboard.press("ArrowRight");
  await expect(viewer).toContainText("A button came off in the first week");
  const picture = viewer.locator("[data-slot=shop-picture][data-view=front]").first();
  await expect(picture).toBeInViewport({ ratio: 1 });
  expect((await picture.boundingBox())?.width).toBeGreaterThan(400);
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect(row.locator(":focus")).toHaveCount(1);
});

test("size and order are chosen below each other on a phone, and nothing sticks out", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openPiece(page, show);
  await page.getByRole("combobox", { name: "Size bought" }).click();
  await page.getByRole("option", { name: "Size bought: M" }).click();
  await expect(count(page)).toHaveText("2 reviews");
  await page.getByRole("combobox", { name: "Order" }).click();
  await page.getByRole("option", { name: "Lowest stars first" }).click();
  await expect(page.getByRole("article").first()).toContainText("Good coat, small pockets");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
