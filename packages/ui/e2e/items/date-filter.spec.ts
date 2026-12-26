import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/date-filter.fixture");

const trigger = (page: Page) => page.getByRole("button", { name: /^Created/ });
const form = (page: Page) => page.getByRole("dialog", { name: "Created" });
const condition = (page: Page) => form(page).getByRole("combobox", { name: "Condition" });

test("by keyboard: another condition, its date, Enter, and back on the button", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await trigger(page).focus();
  await page.keyboard.press("Enter");
  await expect(condition(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("option", { name: "is before" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  // The focus stays on the condition, and the date is still there.
  await expect(condition(page)).toBeFocused();
  await expect(form(page).locator("[data-slot=date-filter-matches]")).toHaveText(
    "From 25 December 2026",
  );
  await page.keyboard.press("Tab");
  await page.keyboard.type("20");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("output")).toHaveText('{"operator":"after","date":"2026-12-20"}');
  await expect(trigger(page)).toBeFocused();
});

test("Escape closes the list of conditions first, and then the form", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await trigger(page).click();
  await condition(page).click();
  await expect(page.getByRole("option")).toHaveCount(9);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("option")).toHaveCount(0);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("output")).toHaveText('{"operator":"before","date":"2026-12-24"}');
});

test("choosing with the mouse in a list keeps the form open", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await trigger(page).click();
  await condition(page).click();
  await page.getByRole("option", { name: "is between" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  // The later day first: they change places, and one press on Apply is enough.
  await page.locator("[data-side=end] input").first().click();
  await page.keyboard.type("01122026");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.locator("output")).toHaveText(
    '{"operator":"between","start":"2026-12-01","end":"2026-12-24"}',
  );
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("a condition too long for its place is cut, and the button to clear it stays inside", async ({
  page,
}) => {
  await open(page);
  const box = await page.getByTestId("narrow").boundingBox();
  const clear = page.getByRole("button", { name: "Clear Shipped" });
  const at = await clear.boundingBox();
  const right = (box?.x ?? 0) + (box?.width ?? 0);
  expect((at?.x ?? 0) + (at?.width ?? 0)).toBeLessThanOrEqual(right);
  await clear.click();
  await expect(page.getByRole("button", { name: "Shipped: any" })).toBeFocused();
});

test("in a side panel all of the longest amount shows, and its unit", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const panel = page.getByTestId("panel");
  const cut = (el: Element) => el.scrollWidth - el.clientWidth;
  expect(await panel.getByRole("textbox", { name: "Number" }).evaluate(cut)).toBe(0);
  expect(await panel.locator("[data-slot=select-value]").nth(1).evaluate(cut)).toBe(0);
  expect(await panel.evaluate(cut)).toBe(0);
});
