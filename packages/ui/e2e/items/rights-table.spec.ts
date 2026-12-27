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
