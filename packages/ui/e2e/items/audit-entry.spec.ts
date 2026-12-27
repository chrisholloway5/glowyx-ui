import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./audit-entry.fixture.js";

const open = fixture("../items/audit-entry.fixture");

test("keeps the table within 320 px", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  await expect(page.getByRole("table", { name: "Changes" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const table = await page.getByRole("table").boundingBox();
  expect((table?.x ?? 0) + (table?.width ?? 0)).toBeLessThanOrEqual(320);
});

test("goes on with Alt and an arrow and stays on the page", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Next entry" }).focus();
  const address = page.url();
  await page.keyboard.press("Alt+ArrowRight");
  expect(await page.evaluate(() => window.steps)).toBe(1);
  expect(page.url()).toBe(address);
});

test("opens the raw record as a tree", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Raw record" }).click();
  await expect(page.getByRole("tree", { name: "Raw record" })).toBeVisible();
});

test("keeps the focus when it goes on from inside the raw record", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Raw record" }).click();
  await page.getByRole("treeitem").first().focus();
  const address = page.url();
  await page.keyboard.press("Alt+ArrowRight");
  await expect(page.getByRole("tree")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Previous entry" })).toBeFocused();
  // There is no entry before it, and the browser's way back isn't taken either.
  await page.keyboard.press("Alt+ArrowLeft");
  expect(page.url()).toBe(address);
  expect(await page.evaluate(() => window.steps)).toBe(1);
});
