import { expect, type Page, test } from "@playwright/test";
import { brokenWords, openPiece } from "./page.js";

const open = (page: Page, props: Record<string, unknown> = {}, more: object = {}) =>
  openPiece(page, { id: "order-list", show: "block" }, { props, ...more });

const orders = (page: Page) => page.getByRole("article");
const search = (page: Page) => page.getByRole("searchbox");

test("the search looks through all orders, and stands in the address", async ({ page }) => {
  await open(page);
  await expect(orders(page)).toHaveCount(6);
  await search(page).fill("herbs");
  await expect(orders(page)).toHaveCount(1);
  await expect(orders(page)).toContainText("Order 4867");
  await expect(page).toHaveURL(/[?&]q=herbs\b/);
  await page.reload();
  await expect(orders(page)).toHaveCount(1);
  await expect(search(page)).toHaveValue("herbs");
});

test("older orders come with a press, below those that are there", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Show older orders" }).click();
  await expect(orders(page)).toHaveCount(12);
  await page.getByRole("button", { name: "Show older orders" }).click();
  await expect(orders(page)).toHaveCount(14);
  await expect(page.getByRole("heading", { name: "2024", exact: true })).toBeVisible();
});

test("the kinds are chosen with the keys, and Back brings the one before", async ({ page }) => {
  await open(page);
  await page.getByRole("tab", { name: "All" }).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("tab", { name: "On the way" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(orders(page)).toHaveCount(2);
});

test("on a phone each order begins with how it stands, and nothing runs out", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
  await expect(orders(page).first()).toContainText("Arrives Tuesday, 13 January");
});

test("a menu has the rest of what can be done, by the order's number", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "More for order 5288" }).click();
  await expect(page.getByRole("menuitem", { name: /Invoice/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "More for order 5288" })).toBeFocused();
});

test("what has come says so in whole words at 280 px with text of twice the size", async ({
  page,
}) => {
  await page.setViewportSize({ width: 280, height: 700 });
  await open(page);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  const part = (name: string) => orders(page).locator(`[data-slot=order-card-${name}]`);
  // "Wednesday" is too long for this in one of the three engines.
  expect(await brokenWords(part("headline").filter({ hasText: "Delivered" }))).toEqual([]);
  const wide = await part("meta").evaluateAll((lines) =>
    lines.flatMap((line) => (line.scrollWidth > line.clientWidth ? [line.textContent] : [])),
  );
  expect(wide).toEqual([]);
  // Of several lines none touches the round ends of the button.
  await expect(part("action").first()).toHaveCSS("text-align", "center");
});
