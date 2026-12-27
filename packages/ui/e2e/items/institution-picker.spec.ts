import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("institution-picker");
const everywhere = { tag: "@engines" };

test("goes on with Enter, and offers the same again as a link", everywhere, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "Remembering");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  const field = page.getByRole("combobox", { name: "School" });
  await field.click();
  await page.keyboard.type("sciences 41");
  await expect(page.getByRole("option").first()).toContainText("41");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#sign-in-\d+$/);
  const link = page.getByRole("link", { name: /Northfield/ });
  await expect(link).toBeVisible();
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(over).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: /^Forget/ }).press("Enter");
  await expect(field).toBeFocused();
  await expect(link).toHaveCount(0);
});

test("leaves what to do in reach when nothing is found", everywhere, async ({ page }) => {
  await open(page, "Missing");
  await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
  await page.getByRole("combobox", { name: "School" }).click();
  await page.keyboard.type("qqq");
  const link = page.getByRole("link", { name: "Ask us" });
  await expect(link).toBeVisible();
  await page.keyboard.press("Escape");
  await link.click();
  await expect(page).toHaveURL(/#help$/);
});
