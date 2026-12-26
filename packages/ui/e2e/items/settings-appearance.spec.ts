import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "settings-appearance", show: "block" };

test("changes the small window with the keyboard, and never moves the focus", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const window = page.getByRole("img", { name: "A small window that shows your choices" });
  const colour = () => window.evaluate((el) => getComputedStyle(el).backgroundColor);
  await page.getByRole("radio", { name: /^Light/ }).click();
  const light = await colour();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: /^Dark/ })).toBeFocused();
  await expect.poll(colour).not.toBe(light);
  const size = () =>
    window
      .getByText("Footbridge")
      .evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize));
  const normal = await size();
  await page.getByRole("radio", { name: "Largest" }).click();
  await expect.poll(size).toBeGreaterThan(normal);
  await expect(page.getByRole("radio", { name: "Largest" })).toBeFocused();
});

test("follows the device, also while the page is open", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await openPiece(page, show);
  const window = page.getByRole("img", { name: "A small window that shows your choices" });
  const still = page.getByRole("switch", { name: "Less movement" });
  await expect(window).toHaveClass(/(^| )light( |$)/);
  await expect(still).not.toBeChecked();
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await expect(window).toHaveClass(/(^| )dark( |$)/);
  await expect(still).toBeChecked();
  await expect(page.getByText("Your device asks for it, so it is on.")).toBeVisible();
});

test("writes the example in another language and by another clock", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  await page.getByRole("combobox", { name: "Written as in" }).click();
  await page.getByRole("option", { name: "Deutsch" }).click();
  await expect(page.getByText(/Donnerstag, 18\. Juni 2026/)).toBeVisible();
  await page.getByRole("combobox", { name: "Clock" }).click();
  await page.getByRole("option", { name: "12 hours" }).click();
  await expect(page.getByText(/11:30.AM/)).toBeVisible();
});
