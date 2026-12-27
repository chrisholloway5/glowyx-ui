import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("typed-early");

const search = (page: Page) => page.getByRole("combobox", { name: "Search" });
const cups = (page: Page) => page.getByRole("textbox", { name: "Quantity, Cup" });
const most = (page: Page) => page.getByRole("textbox", { name: "Most" });
const known = (page: Page) => page.locator("#known");
const awake = (page: Page) => page.locator("html[data-hydrated]").waitFor({ state: "attached" });

test("a search that was begun before the script is there goes on", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Fields", { hydrate: 1500 });
  await search(page).click();
  await page.keyboard.type("soa");
  await awake(page);
  await expect(known(page)).toHaveText('1 of "soa"');
  await expect(search(page)).toBeFocused();
  await page.keyboard.type("p");
  await expect(search(page)).toHaveValue("soap");
  await expect(page.getByRole("option")).toHaveCount(2);
});

test("a number that was begun before the script is there goes on, and counts when it is finished", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Fields", { hydrate: 1500 });
  await cups(page).click();
  await cups(page).press("End");
  await page.keyboard.type("2");
  await awake(page);
  await expect(cups(page)).toHaveValue("12");
  await page.keyboard.press("Backspace");
  await page.keyboard.type("4");
  await expect(cups(page)).toHaveValue("14");
  await page.keyboard.press("Tab");
  await expect(known(page)).toHaveText('14 of ""');
});

test("a number that was finished before the script is there counts", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Fields", { hydrate: 1500 });
  await cups(page).fill("120");
  await search(page).focus();
  await awake(page);
  await expect(cups(page)).toHaveValue("99");
  await expect(known(page)).toHaveText('99 of ""');
  await expect(search(page)).toBeFocused();
});

test("a limit that was begun before the script is there goes on where it was", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Fields", { hydrate: 1500 });
  await most(page).click();
  await page.keyboard.type("13");
  await page.keyboard.press("ArrowLeft");
  await awake(page);
  await expect(page.locator("#most")).toHaveText("13");
  await page.keyboard.type("2");
  await expect(most(page)).toHaveValue("123");
  await expect(page.locator("#most")).toHaveText("123");
});

test("a limit that was finished before the script is there counts", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Fields", { hydrate: 1500 });
  await most(page).fill("1300");
  await search(page).focus();
  await awake(page);
  await expect(most(page)).toHaveValue("500");
  await expect(page.locator("#most")).toHaveText("500");
  await expect(search(page)).toBeFocused();
});
