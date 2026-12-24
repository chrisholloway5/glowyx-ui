import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/pay-button.fixture");

test("pays once for a double click, and keeps the focus until it is paid", async ({ page }) => {
  await openPage(page);
  await page.getByRole("button", { name: "Pay €64.90" }).dblclick();
  const paid = page.getByRole("button", { name: "Paid €64.90" });
  await expect(paid).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("paid")).toHaveText("1");
});

test("long words wrap inside the button", async ({ page }) => {
  await openPage(page);
  const button = page.getByRole("button", { name: /^Order now/ });
  const fits = await button.evaluate((element) => {
    const outer = element.getBoundingClientRect();
    const label = element.querySelector("[data-slot=pay-button-label]")?.getBoundingClientRect();
    if (!label) return false;
    return (
      outer.width === 160 &&
      label.left >= outer.left &&
      label.right <= outer.right &&
      label.top >= outer.top &&
      label.bottom <= outer.bottom
    );
  });
  expect(fits).toBe(true);
});
