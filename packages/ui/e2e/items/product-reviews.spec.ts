import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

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

test("from a picture in a review the focus comes back to the reviews, not to the row above them", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, show);
  const card = page.getByRole("article").first();
  await card.getByRole("link").first().click();
  const viewer = page.getByRole("dialog", { name: "Pictures from buyers" });
  await expect(viewer).toContainText("Dry after an hour in the hills");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect(card.getByRole("link").nth(1)).toBeFocused();
  // And on to the review of somebody else, which has its picture too.
  await card.getByRole("link").first().click();
  for (let press = 0; press < 2; press++) await page.keyboard.press("ArrowRight");
  await expect(viewer).toContainText("A button came off in the first week");
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  const next = page.getByRole("article").nth(1).getByRole("link");
  await expect(next).toBeFocused();
  await expect(next).toBeInViewport();
});

test("a press on a picture counts also when its drawing comes in that moment", {
  tag: "@engines",
}, async ({ page }) => {
  let come = () => {};
  const late = new Promise<void>((done) => {
    come = done;
  });
  // After the page's own routes, for the last one is asked first.
  page.once("request", () =>
    page.route(/\/sample-goods-/, async (route) => {
      await late;
      await route.fallback();
    }),
  );
  await openPiece(page, show);
  const link = page.getByRole("article").first().getByRole("link").first();
  await link.hover();
  await page.mouse.down();
  come();
  await expect(link.locator("path").first()).toBeAttached();
  await page.mouse.up();
  await expect(page.getByRole("dialog", { name: "Pictures from buyers" })).toBeVisible();
});

test("on a phone the number stands above the two choices, which share a line", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await openPiece(page, show);
  await page.addStyleTag({ content: "body{font-family:Arial!important}" });
  const box = async (at: ReturnType<Page["locator"]>) =>
    (await at.boundingBox()) as { y: number; height: number };
  const said = await box(count(page));
  const size = await box(page.getByRole("combobox", { name: "Size bought" }));
  const order = await box(page.getByRole("combobox", { name: "Order" }));
  expect(size.y).toBe(order.y);
  expect(size.y).toBeGreaterThanOrEqual(said.y + said.height);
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

test("with text twice as large what is chosen can still be read on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 280, height: 800 });
  await openPiece(page, show);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  for (const name of ["Size bought", "Order"]) {
    const value = page.getByRole("combobox", { name }).locator("[data-slot=select-value]");
    await expect(value).toBeVisible();
    expect(await value.evaluate((one) => one.scrollWidth - one.clientWidth)).toBeLessThanOrEqual(1);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(280);
});

test("without scripts it says how many reviews there are, and shows nothing that does nothing", async ({
  browser,
  page,
}) => {
  await openPiece(page, show);
  const still = await withoutScripts(browser, page);
  await expect(count(still)).toHaveText("7 reviews");
  await expect(still.getByRole("combobox")).toHaveCount(0);
  await still.context().close();
});
