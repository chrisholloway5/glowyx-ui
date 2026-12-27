import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const id = "status-page";

test("the answer is a status, and a past incident unfolds by keyboard @engines", async ({
  page,
}) => {
  await openPiece(page, { id, show: "block" });
  await expect(page.locator("[data-slot=status-page-band]").getByRole("status")).not.toBeEmpty();
  const past = page.locator("details").first();
  await expect(past.getByRole("list")).toBeHidden();
  await past.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(past.getByRole("list")).toBeVisible();
});

test("on 320 px nothing sticks out", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openPiece(page, { id, show: "block" });
  await expect(page.locator("[data-slot=status-page-band]")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
