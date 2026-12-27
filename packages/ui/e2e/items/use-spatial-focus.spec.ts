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

test("shows all of a box that scrolls before it goes on", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await button(page, "Row 1").focus();
  // Save stands nearer than the fourth row does.
  expect(await walk(page, "Down", "Down", "Down")).toEqual(["Row 2", "Row 3", "Row 4"]);
  await button(page, "Row 12").focus();
  expect(await walk(page, "Down", "Up")).toEqual(["Save", "Row 12"]);
  await button(page, "Film 2").focus();
  expect(await walk(page, "Right", "Right", "Right", "Right")).toEqual([
    "Film 3",
    "Film 4",
    "Film 5",
    "Aside",
  ]);
});

test("passes by what a box doesn't show", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  // The rows go on below Save, but nobody sees them there.
  await button(page, "Save").focus();
  expect((await walk(page, "Down"))[0]).toMatch(/^Film/);
  await button(page, "Foot").focus();
  expect(await walk(page, "Down")).toEqual(["Foot"]);
});

test("goes into a box that takes the focus too, and reads one without buttons to its end", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await button(page, "Before").focus();
  expect(await walk(page, "Right", "Left")).toEqual(["Row 2", "Before"]);
  // Where Tab has left the focus.
  await page.getByRole("region", { name: "List" }).focus();
  expect(await walk(page, "Down")).toEqual(["Row 1"]);
  const terms = page.getByRole("region", { name: "Terms" });
  await terms.focus();
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => terms.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await expect(terms).toBeFocused();
  await terms.evaluate((element) => element.scrollTo({ top: 999, behavior: "instant" }));
  expect(await walk(page, "Down")).toEqual(["Foot"]);
});

test("walks the same way from right to left", { tag: "@engines" }, async ({ page }) => {
  await load(page, { dir: "rtl" });
  await expect(page.getByTestId("area")).toHaveAttribute("data-ready", "");
  await button(page, "Film 2").focus();
  expect(await walk(page, "Left", "Left", "Left", "Left", "Right")).toEqual([
    "Film 3",
    "Film 4",
    "Film 5",
    "Aside",
    "Film 5",
  ]);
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
