import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/menubar.fixture");

const word = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });
const narrow = (page: Page, width: number) =>
  page.locator("#box").evaluate((el, width) => {
    (el as HTMLElement).style.width = `${width}px`;
  }, width);

test("the pointer opens nothing by itself, and changes the menu once one is open", async ({
  page,
}) => {
  await open(page);
  await word(page, "Edit").hover();
  await page.waitForTimeout(300);
  await expect(page.getByRole("menu")).toHaveCount(0);
  await word(page, "File").click();
  await expect(word(page, "New")).toBeVisible();
  await word(page, "Edit").hover();
  await expect(word(page, "Edit one")).toBeVisible();
  await expect(word(page, "New")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
});

test("the arrows go from menu to menu, also out of a submenu", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await word(page, "File").focus();
  await page.keyboard.press("ArrowDown");
  await expect(word(page, "New")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await expect(word(page, "PDF")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(word(page, "Edit one")).toBeVisible();
  await expect(word(page, "PDF")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(word(page, "Edit")).toBeFocused();
});

test("holds the menus without room under More, and all they hold", async ({ page }) => {
  await open(page);
  await expect(word(page, "More")).toBeHidden();
  await word(page, "Format").focus();
  await narrow(page, 240);
  await expect(word(page, "More")).toBeFocused();
  expect(await page.locator("#box").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);

  await page.keyboard.press("Enter");
  await expect(word(page, "Insert")).toBeVisible();
  await page.keyboard.press("End");
  await expect(word(page, "Format").last()).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(word(page, "Format one")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await expect(word(page, "Format deep")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu")).toHaveCount(0);

  await narrow(page, 600);
  await expect(word(page, "More")).toBeHidden();
  await expect(word(page, "Format")).toBeVisible();
});
