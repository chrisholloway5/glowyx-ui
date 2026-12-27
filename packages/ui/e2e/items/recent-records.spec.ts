import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const render = fixture("../items/recent-records.fixture");

test("in the popup at 320px, pinning and removing keep the focus inside", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await render(page);
  await page.getByRole("button", { name: "Recent" }).click();
  const dialog = page.getByRole("dialog");
  const pin = dialog.getByRole("button", { name: /^Pin .* 2$/ });
  await pin.focus();
  await page.keyboard.press("Enter");
  await expect(pin).toBeFocused();
  await expect(pin).toHaveAttribute("aria-pressed", "true");
  await dialog.getByRole("button", { name: /^Remove .* 2 from/ }).focus();
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("link", { name: / 3$/ })).toBeFocused();
  expect(
    await dialog
      .locator("[data-slot=recent-records-body]")
      .evaluate((body) => body.scrollWidth - body.clientWidth),
  ).toBe(0);
});
