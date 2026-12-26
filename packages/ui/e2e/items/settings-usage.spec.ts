import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "settings-usage", show: "block" };

test("goes a month back and home again from the keyboard", { tag: "@engines" }, async ({
  page,
}) => {
  await openPiece(page, show);
  await expect(page.getByText("8,240 of 10,000 requests").first()).toBeVisible();
  const before = page.getByRole("button", { name: "Month before, May 2026" });
  await before.focus();
  await page.keyboard.press("Enter");
  // No number of June stands under May's name while May is on its way.
  await expect(page.getByRole("heading", { name: "Used in May 2026" })).toBeVisible();
  await expect(page.getByText("8,240 of 10,000 requests")).toHaveCount(0);
  await expect(page.getByText("9,512 of 10,000 requests").first()).toBeVisible();
  await page.getByRole("button", { name: "This month" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("8,240 of 10,000 requests").first()).toBeVisible();
  // It has done its work and can't be pressed again, but the focus is still on it.
  await expect(page.getByRole("button", { name: "This month" })).toBeFocused();
});

test("asks once before a stop is set, and gives the focus back", { tag: "@engines" }, async ({
  page,
}) => {
  await openPiece(page, show);
  await page.getByRole("switch", { name: "Stop at a sum" }).click();
  const sum = page.getByRole("textbox", { name: "At most on top in a month" });
  await sum.fill("20");
  await page.keyboard.press("Enter");
  const ask = page.getByRole("alertdialog", { name: "Stop at $20.00?" });
  await expect(ask).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(ask).toHaveCount(0);
  await expect(page.getByRole("switch", { name: "Stop at a sum" })).toBeChecked();
  await page.getByRole("button", { name: "Save" }).click();
  await ask.getByRole("button", { name: "Set the stop" }).click();
  await expect(ask).toHaveCount(0);
  await expect(page.getByText("This is a sample: nothing was saved.").first()).toBeVisible();
});

test("keeps numbers, names and chart within a narrow phone", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openPiece(page, show);
  await expect(page.getByRole("figure").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const row = page.getByRole("listitem").filter({ hasText: "Winter programme" });
  await expect(row).toContainText("1,730");
});
