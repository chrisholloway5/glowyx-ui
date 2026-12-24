import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/command.fixture");

const field = (page: Page) => page.getByRole("combobox", { name: "Plants" });
const list = (page: Page) => page.getByRole("listbox", { name: "Plants" });

/** Whether all of the highlighted row is inside the list. */
const inView = (page: Page) =>
  list(page).evaluate((box) => {
    const row = box.querySelector("[data-highlighted]")?.getBoundingClientRect();
    const { top, bottom } = box.getBoundingClientRect();
    return row !== undefined && row.top >= top - 1 && row.bottom <= bottom + 1;
  });

test("the arrows scroll the list to the row, and never the page", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await field(page).focus();
  for (let i = 0; i < 20; i += 1) await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option", { name: "Trees 9", exact: true })).toHaveAttribute(
    "data-highlighted",
    "",
  );
  await expect.poll(() => inView(page)).toBe(true);
  expect(await list(page).evaluate((box) => box.scrollTop)).toBeGreaterThan(0);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(field(page)).toBeFocused();

  // Back at the first row its heading is there again too.
  for (let i = 0; i < 20; i += 1) await page.keyboard.press("ArrowUp");
  await expect.poll(() => list(page).evaluate((box) => box.scrollTop)).toBe(0);
});

test("a new search begins at the top, and Enter chooses its first row", async ({ page }) => {
  await open(page);
  await field(page).focus();
  for (let i = 0; i < 20; i += 1) await page.keyboard.press("ArrowDown");
  await page.keyboard.type("fruit");
  await expect(page.getByRole("option")).toHaveCount(12);
  await expect.poll(() => list(page).evaluate((box) => box.scrollTop)).toBe(0);
  await page.keyboard.press("Enter");
  await expect(page.getByText("Fruit 1", { exact: true }).last()).toBeVisible();
  await expect(page.locator("output")).toHaveText("Fruit 1");
});

test("a row is called by its name, and its keys describe it", async ({ page }) => {
  await open(page);
  const first = page.getByRole("option").first();
  await expect(first).toHaveAccessibleName("Fruit 1");
  await expect(first).toHaveAccessibleDescription("Ctrl K");
});

test("a mouse that rests over the list does not take the highlight", async ({ page }) => {
  await open(page);
  const third = page.getByRole("option", { name: "Fruit 3", exact: true });
  await third.hover();
  await expect(third).toHaveAttribute("data-highlighted", "");
  // The rows move under the pointer, but the pointer has not moved.
  await field(page).focus();
  for (let i = 0; i < 14; i += 1) await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option", { name: "Trees 5", exact: true })).toHaveAttribute(
    "data-highlighted",
    "",
  );
});

test("in a popover it takes the focus and gives it back", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const trigger = page.getByRole("button", { name: "Choose" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const inner = page.getByRole("combobox", { name: "Label" });
  await expect(inner).toBeFocused();
  await page.keyboard.type("bug");
  await page.keyboard.press("Enter");
  await expect(inner).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(inner).toBeFocused();
  // One Escape, also with something typed.
  await page.keyboard.type("id");
  await page.keyboard.press("Escape");
  await expect(inner).toHaveCount(0);
  await expect(trigger).toBeFocused();
});
