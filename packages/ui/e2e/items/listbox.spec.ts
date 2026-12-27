import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/listbox.fixture");
const list = (page: Page, name: string) => page.getByRole("listbox", { name });
const chosen = (box: Locator) => box.locator("[aria-selected=true]");

/** Whether all of an item can be seen in its list. */
const isInSight = (item: Locator) =>
  item.evaluate((element) => {
    const inner = element.getBoundingClientRect();
    const outer = (element.closest("[role=listbox]") as Element).getBoundingClientRect();
    return (
      inner.top >= outer.top - 1 &&
      inner.bottom <= outer.bottom + 1 &&
      inner.left >= outer.left - 1 &&
      inner.right <= outer.right + 1
    );
  });

test("the chosen item is in sight at the start, in the page and in a dialog", async ({ page }) => {
  await open(page);
  const item = list(page, "One").getByRole("option", { name: "Item 30", exact: true });
  await expect.poll(() => isInSight(item)).toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.getByRole("button", { name: "Open" }).click();
  const inDialog = list(page, "In a dialog").getByRole("option", { name: "Item 20", exact: true });
  await expect.poll(() => isInSight(inDialog)).toBe(true);
});

test("the keys scroll the list and never the page", async ({ page }) => {
  await open(page);
  const box = list(page, "One");
  await box.focus();
  await page.evaluate(() => window.scrollTo(0, 0));
  const active = () => box.locator("[data-highlighted]");
  for (const key of ["End", "ArrowDown", "PageUp", "PageUp", " ", "ArrowUp"]) {
    await page.keyboard.press(key);
    expect(await isInSight(active())).toBe(true);
  }
  await page.keyboard.press("Home");
  await expect(active()).toHaveText("Item 1");
  // With the heading above it.
  expect(await box.evaluate((element) => element.scrollTop)).toBe(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("a wheel over a list without more to show scrolls the page", async ({ page }) => {
  await open(page);
  await list(page, "Short").hover();
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test("Space goes on with a word, and chooses once typing rests", async ({ page }) => {
  await open(page);
  const box = list(page, "One");
  await box.focus();
  await page.keyboard.type("item 7");
  await expect(box.locator("[data-highlighted]")).toHaveText("Item 7");
  await expect(chosen(box)).toHaveText("Item 30");
  await page.waitForTimeout(900);
  await page.keyboard.press("Space");
  await expect(chosen(box)).toHaveText("Item 7");
});

test("a click chooses one, Ctrl adds and Shift takes all in between", async ({ page }) => {
  await open(page);
  const files = list(page, "Files");
  const item = (n: number) => files.getByRole("option", { name: `Item ${n}`, exact: true });
  await item(1).click();
  await item(3).click();
  await expect(chosen(files)).toHaveText(["Item 3"]);
  await item(1).click({ modifiers: ["ControlOrMeta"] });
  await expect(chosen(files)).toHaveText(["Item 1", "Item 3"]);
  await item(3).click();
  await page.keyboard.press("Shift+ArrowDown");
  await page.keyboard.press("Shift+ArrowDown");
  await expect(chosen(files)).toHaveText(["Item 3", "Item 4", "Item 6"]);
  await item(1).click({ modifiers: ["Shift"] });
  await expect(chosen(files)).toHaveText(["Item 1", "Item 2", "Item 3"]);
  expect(await page.evaluate(() => String(getSelection()))).toBe("");
});

test("the arrows go through the list from the search, which keeps the focus", async ({ page }) => {
  await open(page);
  const search = page.getByRole("combobox", { name: "Find an item" });
  const box = list(page, "Searched");
  await search.click();
  await page.keyboard.type("4");
  await expect(box.getByRole("option")).toHaveCount(5);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(chosen(box)).toHaveText("Item 14");
  await expect(search).toBeFocused();
  // A click into the list takes the focus there, and shows no second mark.
  await box.getByRole("option", { name: "Item 24" }).click();
  await expect(box).toBeFocused();
  await expect(chosen(box)).toHaveText("Item 24");
  await expect(box.locator("[data-highlighted]")).toHaveCount(0);
});

test("says that there is nothing only where there is nothing", async ({ page }) => {
  await open(page);
  const said = page.locator("[data-slot=listbox-nothing]:visible");
  await expect(list(page, "Short").getByRole("option")).toHaveCount(2);
  await expect(said).toHaveCount(0);
  const search = page.getByLabel("Find an item");
  await search.fill("nowhere");
  await expect(said).toHaveCount(1);
  await search.fill("");
  await expect(said).toHaveCount(0);
});

test("a horizontal list scrolls sideways to its item", async ({ page }) => {
  await open(page);
  const box = list(page, "Across");
  await box.focus();
  await page.keyboard.press("End");
  expect(await isInSight(box.locator("[data-highlighted]"))).toBe(true);
  await page.keyboard.press("Home");
  expect(await isInSight(box.locator("[data-highlighted]"))).toBe(true);
});

test.describe("by finger", () => {
  test.use({ hasTouch: true });
  test("each tap adds or takes away one, and another leaves the rest", async ({ page }) => {
    await open(page);
    const files = list(page, "Files");
    const item = (n: number) => files.getByRole("option", { name: `Item ${n}`, exact: true });
    await item(1).tap();
    await item(3).tap();
    await expect(chosen(files)).toHaveText(["Item 1", "Item 3"]);
    await item(1).tap();
    await expect(chosen(files)).toHaveText(["Item 3"]);
  });
});
