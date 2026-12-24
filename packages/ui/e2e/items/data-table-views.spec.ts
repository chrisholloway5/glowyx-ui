import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const views = itemPage("data-table-views");
const open = (page: Page) => views.open(page, "Kept");
const everywhere = { tag: "@engines" };

const view = (page: Page, name: string | RegExp) => page.getByRole("radio", { name });
const current = (page: Page) => page.getByRole("radio", { checked: true });
const more = (page: Page) => page.getByRole("button", { name: /more$/ });

test("keeps the current view in the row, whichever it is", everywhere, async ({ page }) => {
  await open(page);
  await expect(view(page, "Old")).toBeHidden();
  await more(page).click();
  await page.getByRole("menuitem", { name: "Old" }).click();
  await expect(current(page)).toHaveAccessibleName("Old");
  await expect(current(page)).toBeInViewport({ ratio: 1 });
  await expect(page.locator("samp")).toHaveText("Old");
  const row = await page.getByTestId("box").boundingBox();
  const tab = await current(page).boundingBox();
  expect((tab?.x ?? 0) + (tab?.width ?? 0)).toBeLessThanOrEqual((row?.x ?? 0) + (row?.width ?? 0));
});

test("walks with the arrow keys over the views that are seen", async ({ page }) => {
  await open(page);
  await view(page, "Everything").focus();
  await page.keyboard.press("ArrowRight");
  await expect(view(page, "Late ones")).toBeFocused();
  await expect(view(page, "Late ones")).toBeChecked();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  // Round to the last one that has room, never to one that nobody sees.
  await expect(current(page)).toBeFocused();
  await expect(current(page)).toBeInViewport({ ratio: 1 });
});

test("saves a changed view as another, by keyboard", everywhere, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Change" }).click();
  await expect(view(page, /^Everything.*changed$/)).toBeVisible();
  await page.getByRole("button", { name: "Save as new" }).press("Enter");
  await expect(page.getByRole("textbox", { name: "Name" })).toBeFocused();
  await page.keyboard.type("Mine");
  await page.keyboard.press("Enter");
  await expect(view(page, "Mine")).toBeChecked();
  await expect(view(page, "Mine")).toBeFocused();
  await page.waitForFunction(() => localStorage.getItem("e2e-views")?.includes("Mine"));
  await open(page);
  await more(page).click();
  await page.getByRole("menuitem", { name: "Mine" }).click();
  await expect(page.locator("samp")).toHaveText("other");
});

test("renames from the options without leaving them for the row", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Options for Everything" }).press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  await expect(view(page, "Everything")).toBeChecked();
  await page.keyboard.press("Enter");
  const field = page.getByRole("textbox", { name: "Name" });
  await expect(field).toBeFocused();
  // The name is marked, so that typing replaces it.
  await page.keyboard.type("All");
  await expect(field).toHaveValue("All");
  await page.keyboard.press("Escape");
  await expect(field).toBeHidden();
  await expect(view(page, "Everything")).toBeFocused();
});

test("brings a table back as it was left", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Hide two" }).click();
  await expect(page.locator("output")).toHaveText("a d");
  await page.waitForFunction(() => localStorage.getItem("e2e-table")?.includes('"b"'));
  await open(page);
  await expect(page.locator("output")).toHaveText("a d");
});
