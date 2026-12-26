import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const open = (page: Page, props: Record<string, unknown> = {}, more: object = {}) =>
  openPiece(page, { id: "cart-page", show: "block" }, { props, ...more });

const bar = (page: Page) => page.locator("[data-slot=sticky-bar]");
const pay = (page: Page) =>
  page.locator("[data-slot=cart-footer]").getByRole("link", { name: "Go to checkout" });

test("on a phone the total stays at hand while the goods go by, and leaves at its place", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await open(page);
  await expect(bar(page)).toBeVisible();
  await expect(bar(page)).toContainText("€54.90");
  await pay(page).scrollIntoViewIfNeeded();
  await expect(bar(page)).toBeHidden();
  // Nor does it come back below the sums.
  await page.getByRole("heading", { name: "Saved for later" }).scrollIntoViewIfNeeded();
  await expect(bar(page)).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(bar(page)).toBeHidden();
});

/** How far the bar reaches over the middle of what has the focus, in px. Firefox leaves the edge of one under it. */
const hidden = (page: Page) =>
  page.evaluate(() => {
    const it = document.activeElement?.getBoundingClientRect();
    const over = document.querySelector("[data-slot=sticky-bar][data-stuck]");
    if (!it || !over || over.contains(document.activeElement)) return 0;
    return Math.max(0, it.bottom - it.height / 2 - over.getBoundingClientRect().top);
  });

test("the bar hides nothing that has the focus, at 320 px and with text of twice the size", async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await expect(bar(page)).toBeVisible();
  const controls = page
    .locator("[data-slot=cart]")
    .locator("a[href], button:not(:disabled), input:not(:disabled)");
  const count = await controls.count();
  expect(count).toBeGreaterThan(8);
  await page.locator("body").press("Home");
  for (let i = 0; i < count; i++) {
    const next = controls.nth(i);
    // Safari's Tab passes by links and buttons.
    if (browserName === "webkit") await next.focus();
    else await page.keyboard.press("Tab");
    // The bar leaves a frame after its place has come.
    await expect.poll(() => hidden(page), { message: `control ${i}` }).toBeLessThanOrEqual(1);
  }
});

test("what is taken out leaves Undo in its place, and nothing above it moves", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  const first = page.getByRole("link", { name: "Small bowl" });
  const before = await first.boundingBox();
  await page.getByRole("button", { name: "Remove Pot for herbs" }).click();
  const undo = page.getByRole("button", { name: "Undo, put Pot for herbs back" });
  await expect(undo).toBeFocused();
  await expect(page.locator("[data-slot=cart-footer]")).toContainText("€42.90");
  expect(await first.boundingBox()).toEqual(before);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("link", { name: "Pot for herbs" })).toBeVisible();
  await expect(page.locator("[data-slot=cart-footer]")).toContainText("€54.90");
});

test("the sums stand still while a quantity changes, and the sum stays beside the goods", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await open(page);
  const rows = page.locator("[data-slot=order-summary-row]");
  const before = await pay(page).boundingBox();
  await page.getByRole("button", { name: "One less, Small bowl" }).click();
  await expect(rows.first()).toContainText("€30.50");
  expect(await pay(page).boundingBox()).toEqual(before);
  // It is a card of its own height, so it sticks to the top while the goods go by.
  const card = page.locator("[data-slot=cart-footer]");
  await page.evaluate(() => window.scrollTo(0, 200));
  await expect.poll(async () => Math.round((await card.boundingBox())?.y ?? 0)).toBe(24);
});

test("a cart in which nothing is left leads on", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, {
    items: [{ id: "a", name: "Brass hook", quantity: 1, price: "6.50" }],
    saved: [],
  });
  await page.getByRole("button", { name: "Remove Brass hook" }).click();
  await expect(page.getByRole("link", { name: "See what is new" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Go to checkout" })).toHaveCount(0);
  await expect(bar(page)).toHaveCount(0);
});
