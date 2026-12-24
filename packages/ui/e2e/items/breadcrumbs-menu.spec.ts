import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/breadcrumbs-menu.fixture");
test.use({ viewport: { width: 1000, height: 600 } });

const widen = (page: Page, width: number) =>
  page.locator("#box").evaluate((el, width) => {
    (el as HTMLElement).style.width = `${width}px`;
  }, width);
const fits = (page: Page) =>
  page.locator("#box").evaluate((el) => el.scrollWidth <= el.clientWidth);
const more = (page: Page) => page.locator("nav button");

test("folds the middle where there is no room, and unfolds again", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await expect(more(page)).toBeHidden();
  await widen(page, 320);
  await expect(more(page)).toBeVisible();
  expect(await fits(page)).toBe(true);
  await expect(page.getByRole("link", { name: "Home" })).toBeVisible();
  await expect(page.getByText("Meeting rooms")).toBeVisible();
  await expect(page.getByRole("link", { name: "Netherlands" })).toBeHidden();

  await more(page).click();
  await expect(page.getByRole("menuitem", { name: "Netherlands" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(more(page)).toBeFocused();

  await widen(page, 900);
  await expect(more(page)).toBeHidden();
  await expect(page.getByRole("link", { name: "Netherlands" })).toBeVisible();
});

test("the focus is never lost with what folds away", async ({ page }) => {
  await open(page);
  await page.getByRole("link", { name: "Netherlands" }).focus();
  await widen(page, 320);
  await expect(more(page)).toBeFocused();
  await widen(page, 900);
  await expect(page.locator("nav a:focus")).toHaveCount(1);
});

test("is one link back to the parent on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 600 });
  await open(page);
  const links = page.getByRole("link").filter({ visible: true });
  await expect(links).toHaveCount(1);
  await expect(links).toContainText("Second floor");
  await expect(links).toHaveAttribute("href", "#4");
  expect((await links.boundingBox())?.height).toBeGreaterThanOrEqual(24);
});
