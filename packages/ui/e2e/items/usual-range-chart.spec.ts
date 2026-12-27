import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/usual-range-chart.fixture");

test("the keys walk the days, and a narrow chart doesn't scroll sideways", async ({ page }) => {
  await open(page);
  const slider = page.getByRole("slider", { name: "Visitors" });
  await slider.focus();
  await page.keyboard.press("Home");
  await expect(slider).toHaveAttribute("aria-valuetext", /^January 1: .*usual .* to .*years?$/);
  await expect(page.locator('[data-slot="usual-range-chart-path-area"]')).toBeAttached();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
