import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const load = fixture("../items/use-spatial-focus.fixture");

async function open(page: Page) {
  await load(page);
  await expect(page.getByTestId("area")).toHaveAttribute("data-ready", "");
}

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** Presses the arrows one after the other, and says what has the focus after each. */
async function walk(page: Page, ...arrows: readonly string[]) {
  const names: string[] = [];
  for (const arrow of arrows) {
    await page.keyboard.press(`Arrow${arrow}`);
    names.push(
      await page.evaluate(() => {
        const at = document.activeElement;
        return at?.ariaLabel ?? at?.textContent ?? "";
      }),
    );
  }
  return names;
}

test("goes to the tile that stands there", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await button(page, "Wide").focus();
  expect(await walk(page, "Right", "Down", "Left", "Left", "Up")).toEqual([
    "Corner",
    "Three",
    "Two",
    "One",
    "Wide",
  ]);
  // Nothing stands there.
  expect(await walk(page, "Up", "Left")).toEqual(["Wide", "Wide"]);
});

test("brings a tile below into view", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await button(page, "One").focus();
  // Through the field, in which up and down do nothing else.
  expect(await walk(page, "Down", "Down")).toEqual(["Search", "Far"]);
  await expect(button(page, "Far")).toBeInViewport({ ratio: 1 });
});

test("leaves a field and a menu their arrows", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const field = page.getByLabel("Search");
  await field.focus();
  await field.evaluate((input: HTMLInputElement) => input.setSelectionRange(0, 0));
  expect(await walk(page, "Right")).toEqual(["Search"]);
  expect(await field.evaluate((input: HTMLInputElement) => input.selectionStart)).toBe(1);

  await button(page, "Options").focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Rename" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Delete" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(button(page, "Options")).toBeFocused();
  // Not a key for the menu.
  expect(await walk(page, "Left")).toEqual(["Search"]);
});
