import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const id = "alert-inbox";

test("open one by keyboard, take it and close it @engines", async ({ page }) => {
  await openPiece(page, { id, show: "block" });
  const grid = page.getByRole("grid", { name: "Open alarms" });
  await grid.getByRole("button", { name: "Payment errors" }).click();
  await page.getByRole("button", { name: "Take", exact: true }).click();
  await expect(page.getByText("Taken over: Payment errors")).toBeVisible();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(page.getByLabel("Cause")).toBeFocused();
  await page.getByLabel("Cause").selectOption("fixed");
  await page.getByRole("button", { name: "Close alarm" }).click();
  await expect(page.getByText("Closed: Payment errors")).toBeVisible();
  await expect(page.getByRole("button", { name: "Reopen", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Payment errors" })).toBeFocused();
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
});

test("on a phone the alarm takes the list's place, and Back returns to its row", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openPiece(page, { id, show: "block" });
  await page.getByRole("button", { name: "Payment errors" }).click();
  await expect(page.getByRole("heading", { name: "Payment errors" })).toBeFocused();
  await expect(page.getByRole("grid")).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole("button", { name: "All alarms" }).click();
  await expect(page.getByRole("grid")).toBeVisible();
  await expect(page.getByRole("row", { name: /Payment errors/ }).locator(":focus")).toHaveCount(1);
});

test("a double press on a row of a phone does nothing to the alarm behind it", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openPiece(page, { id, show: "block" });
  await page.getByRole("button", { name: "Payment errors" }).dblclick();
  await expect(page.getByRole("heading", { name: "Payment errors" })).toBeFocused();
  await expect(page.getByText(/^(Taken over|Closed|Asleep):? /)).toHaveCount(0);
  await expect(page.locator("[data-slot=alert-inbox-question]")).toHaveCount(0);
});

test("choosing two brings the actions", async ({ page }) => {
  await openPiece(page, { id, show: "block" });
  await page.getByRole("checkbox", { name: "Choose Payment errors" }).click();
  await page.getByRole("checkbox", { name: "Choose Disk nearly full" }).click();
  const bar = page.getByRole("toolbar", { name: "Actions for the selection" });
  await expect(bar).toBeVisible();
  // What is wanted most stands in the bar itself, and the menu keeps the rest.
  await expect(bar.getByRole("button", { name: /^Take/ })).toBeVisible();
  await bar.getByRole("button", { name: "More actions" }).click();
  await page.getByRole("menuitem", { name: "Close" }).click();
  await expect(page.getByLabel("Cause")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByLabel("Cause")).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
});
