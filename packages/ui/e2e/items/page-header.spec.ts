import { expect, type Locator, type Page, test } from "@playwright/test";
import { askFromMenu, menuWays } from "../menu-ways.js";
import { itemPage } from "./page.js";

const { open } = itemPage("page-header");

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It has no box");
  return { ...found, right: found.x + found.width, bottom: found.y + found.height };
}

const header = (page: Page) => page.locator("[data-slot=page-header]").first();
const scrollTo = (page: Page, y: number) => page.evaluate((to) => window.scrollTo(0, to), y);
const pageHeight = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight);

test("the small bar has the same buttons, no second heading, and moves nothing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  await open(page, "Page");
  await expect(header(page)).not.toHaveAttribute("data-condensed");
  const before = await pageHeight(page);
  await page.getByRole("button", { name: "Share" }).focus();
  await scrollTo(page, 400);
  await expect(header(page)).toHaveAttribute("data-condensed", "");
  expect(await pageHeight(page)).toBe(before);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.locator("#title, #share, #edit")).toHaveCount(3);
  await expect(page.getByRole("button", { name: "Share" })).toBeFocused();
  await expect(page.getByRole("button", { name: "Edit" })).toBeInViewport({ ratio: 1 });
  // The third one beside the main one has no room there.
  await expect(page.getByRole("button", { name: "Archive" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Budget" })).toBeInViewport({ ratio: 1 });
  expect((await box(page.locator("[data-slot=page-header-actions-row]"))).y).toBe(0);

  await scrollTo(page, 0);
  await expect(header(page)).not.toHaveAttribute("data-condensed");
  await expect(page.getByRole("button", { name: "Archive" })).toBeVisible();
});

test("what the keyboard reaches is never under the bar", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  await open(page, "Page");
  await page.getByRole("link", { name: "Row 30" }).focus();
  for (let at = 29; at >= 12; at -= 1) {
    await page.keyboard.press("Shift+Tab");
    const link = page.getByRole("link", { name: `Row ${at}`, exact: true });
    await expect(link).toBeFocused();
    await expect
      .poll(async () => (await box(link)).y - (await box(header(page))).bottom)
      .toBeGreaterThanOrEqual(0);
  }
});

test("a header no higher than the bar stays as it is", async ({ page }) => {
  await open(page, "Low");
  expect((await box(header(page))).y).toBe(0);
  await scrollTo(page, 500);
  await expect(page.getByRole("heading", { name: "Members" })).toBeInViewport({ ratio: 1 });
  await expect(header(page)).not.toHaveAttribute("data-condensed");
});

test("on a phone the main action stays and the others are in the menu", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "Long");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const menu = page.getByTestId("menu");
  await expect(menu.getByRole("button")).toHaveText(["Edit", ""]);
  await menu.getByRole("button", { name: "More actions" }).click();
  await expect(page.getByRole("menuitem")).toHaveText(["Share", "Duplicate", "Archive"]);
  await expect(page.getByTestId("wrap").getByRole("button")).toHaveCount(4);
});

test("a long title wraps beside the actions, and nothing left out leaves a gap", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await open(page, "Long");
  for (const id of ["menu", "wrap"]) {
    const part = page.getByTestId(id);
    const title = await box(part.getByRole("heading"));
    const actions = await box(part.locator("[data-slot=page-header-actions]"));
    expect(title.right).toBeLessThanOrEqual(actions.x);
    expect(actions.right).toBeLessThanOrEqual(1000);
    expect(title.height).toBeGreaterThan(60);
  }
  const alone = page.getByTestId("alone");
  const height = (await box(alone.getByRole("heading"))).height;
  expect((await box(alone.locator("header"))).height).toBe(height);
  // 1lh is rounded to a part of a pixel.
  const loading = await box(page.getByTestId("loading").getByRole("heading"));
  expect(Math.abs(loading.height - height)).toBeLessThan(0.1);
});

for (const way of menuWays) {
  test(`an entry of the menu opens the dialog that stands around its button, by ${way.by}, ${way.pace}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await open(page, "Wide");
    const button = page.getByRole("button", { name: "More actions" });
    const dialog = page.getByRole("dialog", { name: "Archive all of them?" });
    await askFromMenu(way, { button, entry: "Archive", dialog });
    await expect(button).toBeFocused();
  });
}

test("the button itself gets the focus back when it has room by then", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "Wide");
  await page.getByRole("button", { name: "More actions" }).click();
  await page.getByRole("menuitem", { name: "Archive" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.setViewportSize({ width: 1000, height: 700 });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Archive" })).toBeFocused();
});

test("with text at 200% the words of a button wrap on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page, "Wide");
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  const main = page.getByRole("button", { name: "Download all invoices" });
  const { x, right } = await box(main);
  expect(x).toBeGreaterThanOrEqual(0);
  expect(right).toBeLessThanOrEqual(320);
  expect(await main.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
});
