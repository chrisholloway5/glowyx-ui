import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./rights-table.fixture.js";

const open = fixture("../items/rights-table.fixture");

test("keeps the names of the rights in sight while the roles scroll", async ({ page }) => {
  await open(page);
  const name = page.getByRole("rowheader", { name: "See plans" });
  const before = await name.boundingBox();
  await page.getByRole("button", { name: /^Role 1, See plans/ }).focus();
  await page.keyboard.press("End");
  const last = page.getByRole("button", { name: /^Role 8, See plans/ });
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport({ ratio: 1 });
  expect((await name.boundingBox())?.x).toBeCloseTo(before?.x ?? 0, 0);
});

test("offers the states at the context menu key and returns to the cell", async ({ page }) => {
  await open(page);
  const cell = page.getByRole("button", { name: /^Role 1, See plans/ });
  await cell.focus();
  await page.keyboard.press("Shift+F10");
  await expect(page.getByRole("menuitemradio", { name: "Allowed" })).toBeVisible();
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  await expect(cell).toHaveAccessibleName("Role 1, See plans: allowed");
  await expect(cell).toBeFocused();
  await page.keyboard.press("Space");
  await expect(cell).toHaveAccessibleName("Role 1, See plans: denied");
});

test("shows one role at a time on a phone, without a sideways scroll", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  await expect(page.getByRole("columnheader")).toHaveCount(2);
  await page.getByRole("combobox", { name: "Role" }).selectOption("r3");
  await expect(page.getByRole("button", { name: /^Role 4, See plans/ })).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
});

test("starts from the right in right-to-left text", async ({ page }) => {
  await open(page, { dir: "rtl" });
  const name = await page.getByRole("rowheader", { name: "See plans" }).boundingBox();
  const first = await page.getByRole("button", { name: /^Role 1, See plans/ }).boundingBox();
  expect(name?.x).toBeGreaterThan(first?.x ?? 0);
});

test("takes one step for a held key", async ({ page }) => {
  await open(page);
  const cell = page.getByRole("button", { name: /^Role 1, See plans/ });
  await cell.focus();
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(cell).toHaveAccessibleName("Role 1, See plans: allowed");
});

test("leaves no cell below the headings that stay", async ({ page }) => {
  await open(page);
  /** Whether what has the focus can be seen: at the middle of its upper and first edge nothing lies on it. */
  const isSeen = () =>
    page.evaluate(() => {
      const cell = document.activeElement as HTMLElement;
      const { left, top, width, height } = cell.getBoundingClientRect();
      return [
        [left + width / 2, top + 2],
        [left + 2, top + height / 2],
      ].every(([x, y]) => cell.contains(document.elementFromPoint(x as number, y as number)));
    });
  await page.getByRole("button", { name: /^Role 1, See plans/ }).focus();
  await page.keyboard.press("Control+End");
  await expect(page.getByRole("button", { name: /^Role 8, Book room 24/ })).toBeFocused();
  for (let step = 0; step < 16; step++) await page.keyboard.press("ArrowUp");
  expect(await isSeen()).toBe(true);
  for (let step = 0; step < 6; step++) await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("button", { name: /^Role 2, Book room 8/ })).toBeFocused();
  expect(await isSeen()).toBe(true);
});

test("opens one menu for the menu key, also when the key lets go", async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    addEventListener("contextmenu", (event) => {
      if (!event.defaultPrevented) document.title = "a second menu";
    });
  });
  const cell = page.getByRole("button", { name: /^Role 2, Book room 3:/ });
  await cell.focus();
  await page.keyboard.press("ContextMenu", { delay: 200 });
  const menu = page.getByRole("menu");
  await expect(menu).toHaveCount(1);
  // At the cell it is about.
  const [from, to] = [await cell.boundingBox(), await menu.boundingBox()];
  expect(Math.abs((to?.x ?? 0) - (from?.x ?? 999))).toBeLessThan(12);
  expect((to?.y ?? 0) - (from?.y ?? 999)).toBeGreaterThan(0);
  expect(await page.title()).not.toBe("a second menu");
});

for (const width of [320, 720]) {
  test(`shows a whole cell with text of double the size, ${width} px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    await expect(page.getByRole("combobox", { name: "Role" })).toBeVisible();
    await page.getByRole("button", { name: /^Role 1, See plans/ }).focus();
    const covered = await page.evaluate(() => {
      const cell = document.activeElement as HTMLElement;
      const { left, top, width, height } = cell.getBoundingClientRect();
      return [0.05, 0.5, 0.95].filter((part) => {
        const there = document.elementFromPoint(left + width * part, top + height / 2);
        return !cell.contains(there);
      });
    });
    expect(covered).toEqual([]);
  });
}
