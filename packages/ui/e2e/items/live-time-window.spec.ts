import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/live-time-window.fixture");

test("steps by Alt and the arrows without leaving the page", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const trigger = page.locator("[data-slot=live-time-window-trigger]");
  await expect(trigger).toHaveText("Last 15 minutes, live");
  await trigger.focus();
  const address = page.url();
  await page.keyboard.press("Alt+ArrowLeft");
  await expect(trigger).not.toContainText("live");
  await page.keyboard.press("Alt+ArrowRight");
  await expect(trigger).toHaveText("Last 15 minutes, live");
  expect(page.url()).toBe(address);
});

test("reads a typed length and gives the focus back", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  const trigger = page.locator("[data-slot=live-time-window-trigger]");
  await trigger.click();
  await page.getByRole("textbox", { name: "Type a time" }).fill("last 90 min");
  await page.keyboard.press("Enter");
  // Some engines put a comma between the two parts of a length, and some none.
  await expect(trigger).toHaveText(/^Last 1 hour,? 30 minutes, live$/);
  await expect(trigger).toBeFocused();
});

test("stays within 320 px with the popover open", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  await page.locator("[data-slot=live-time-window-trigger]").click();
  await expect(page.getByRole("textbox")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
