import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/time-zone-select.fixture");

test("knows this browser's zones by their short names", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const field = page.getByRole("combobox", { name: "Time zone" });
  await field.click();
  // Each engine has a list of its own, and old names in it.
  expect(await page.getByRole("option").count()).toBeGreaterThan(300);
  await field.fill("est");
  await expect(page.getByRole("option").first()).toContainText("New York");
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue(/New York/);
  await expect(field).toBeFocused();
});

test("the open list stays inside a narrow page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  await page.getByRole("combobox").click();
  const list = await page.getByRole("listbox").boundingBox();
  expect(list?.x).toBeGreaterThanOrEqual(0);
  expect((list?.x ?? 0) + (list?.width ?? 999)).toBeLessThanOrEqual(320);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
