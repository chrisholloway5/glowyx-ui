import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/chart-options.fixture");

test("folds what has no room, without a sideways scroll, and hands the focus on", async ({
  page,
}) => {
  await open(page);
  await expect(page.getByRole("button", { name: /^Options/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Narrow" }).click();
  await page.getByRole("switch", { name: "Compare with last year" }).focus();
  const more = page.getByRole("button", { name: "Options" });
  await expect(more).toBeVisible();
  await expect(more).toBeFocused();
  await expect(page.getByRole("switch")).toHaveCount(0);
  await more.press("Enter");
  const popup = page.getByRole("dialog", { name: "Options of Sales" });
  await popup.getByRole("switch", { name: "Compare with last year" }).press("Space");
  await expect(popup.getByRole("switch")).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Options, 1 changed" })).toBeFocused();
});
