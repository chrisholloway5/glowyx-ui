import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";
import { withoutScripts } from "./without-scripts.js";

const tag = "@engines";
const show = { id: "food-item", show: "block" };

const button = (page: Page) => page.getByRole("button", { name: /^Add, / });
async function open(page: Page, width: number, height: number, props = {}) {
  await page.setViewportSize({ width, height });
  await openPiece(page, show, { props });
}
/** Whether all of it is in the window. */
const isInWindow = async (page: Page, top: number, bottom: number) =>
  top >= 0 && bottom <= (page.viewportSize()?.height ?? 0);

test("keeps the button with the sum in sight on a phone, and leads to what is missing", {
  tag,
}, async ({ page }) => {
  await open(page, 390, 700);
  const sauces = page.getByRole("radiogroup", { name: /^Sauce/ });
  await page.getByRole("radio", { name: /^For two/ }).click();
  await expect(button(page)).toHaveText(/13\.50/);
  await page.getByRole("textbox", { name: "A note to the kitchen" }).scrollIntoViewIfNeeded();
  const box = await button(page).boundingBox();
  expect(await isInWindow(page, box?.y ?? -1, (box?.y ?? 0) + (box?.height ?? 0))).toBe(true);
  await button(page).click();
  await expect(sauces.getByRole("radio").first()).toBeFocused();
  await expect(sauces.getByText("Choose 1 here")).toBeInViewport();
});

test("can be chosen with the keys alone", { tag }, async ({ page, browserName }) => {
  await open(page, 1280, 900);
  await page.getByRole("radio", { name: /^For one/ }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: /^For two/ })).toBeChecked();
  if (browserName === "webkit") return; // Safari's Tab leaves some controls out unless people set it otherwise.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(page.getByRole("radio", { name: /^Yoghurt/ })).toBeChecked();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(page.getByRole("checkbox", { name: /^Egg/ })).toBeChecked();
  await expect(button(page)).toHaveText(/15\.00/);
});

test("refuses a note that is too long, and keeps it", { tag }, async ({ page }) => {
  await open(page, 390, 800, {
    value: {
      dish: "flat-bread",
      choices: { size: { small: 1 }, sauce: { green: 1 } },
      quantity: 1,
      note: "",
    },
  });
  const note = page.getByRole("textbox", { name: "A note to the kitchen" });
  await note.fill("a".repeat(150));
  await page.getByRole("button", { name: /^Change, / }).click();
  await expect(note).toBeFocused();
  await expect(page.getByText("Take 10 characters out.")).toBeVisible();
  await note.fill("a".repeat(140));
  await page.getByRole("button", { name: /^Change, / }).click();
  await expect(page.getByText(/is in your order/)).toBeVisible();
});

test("doesn't move under the finger when an extra is refused or a message comes", {
  tag,
}, async ({ page }) => {
  await open(page, 390, 800);
  for (const name of [/^Egg/, /^Olives/, /^Grilled/]) {
    await page.getByRole("checkbox", { name }).click();
  }
  const seeds = page.getByRole("checkbox", { name: /^Toasted seeds/ });
  await seeds.scrollIntoViewIfNeeded();
  const before = await seeds.boundingBox();
  await seeds.click();
  await expect(page.getByText("3 at most: take one away first").first()).toBeVisible();
  await expect(seeds).not.toBeChecked();
  expect((await seeds.boundingBox())?.y).toBe(before?.y);
});

test("keeps inside a narrow window with long words", { tag }, async ({ page }) => {
  const long = "Donaudampfschifffahrtsgesellschaftsbrot";
  const option = { id: "one", name: long, price: "1000.00", contains: [] };
  const groups = [{ id: "a", name: long, options: [option] }];
  await open(page, 320, 700, {
    dish: { id: "x", name: long, description: long, price: "1234.50", groups },
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("shows the dish, its choices and the telephone without scripts", { tag }, async ({
  browser,
  page,
}) => {
  await open(page, 390, 800);
  const plain = await withoutScripts(browser, page);
  await expect(plain.getByText("To order this, ring us:")).toBeVisible();
  await expect(plain.getByRole("link", { name: "+351 210 555 019" })).toBeVisible();
  await expect(plain.getByText("Walnut and garlic")).toBeVisible();
  await expect(button(plain)).toBeHidden();
  await plain.context().close();
});
