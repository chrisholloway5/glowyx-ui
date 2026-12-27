import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const id = "dashboard-filter-bar";

test("on a phone a sheet applies the period at once, and gives the focus back @engines", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openPiece(page, { id, show: "block" });
  const opener = page.getByRole("button", { name: "Filters" });
  await opener.click();
  const sheet = page.getByRole("dialog", { name: "Filters" });
  await sheet.getByRole("button", { name: /^Period:/ }).click();
  const picker = page.getByRole("dialog", { name: "Period" });
  await picker.getByRole("radio", { name: "Last 7 days" }).click();
  await picker.getByRole("button", { name: "Apply" }).click();
  // The picker that came with the press stands where the button was.
  await expect(sheet.getByRole("combobox", { name: "Period" })).toContainText("Last 7 days");
  await sheet.getByRole("button", { name: "Apply" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(opener).toBeFocused();
  await expect(page.getByRole("status").first()).toContainText("Last 7 days");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("on a wide page the chips come by themselves and hand the focus on", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openPiece(page, { id, show: "block" });
  await page.getByRole("combobox", { name: "Saved view" }).selectOption("web");
  const bar = page.getByRole("group", { name: "Filters" });
  await bar.getByRole("button", { name: "Remove filter: Channel" }).click();
  await expect(page.getByRole("status").first()).not.toContainText("On the web");
  await expect
    .poll(() => page.evaluate(() => !!document.activeElement?.closest("[data-slot=filter-bar]")))
    .toBe(true);
});
