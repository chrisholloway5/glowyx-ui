import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("change-summary");

test("the focus stays in the dialog as changes are taken back", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Review");
  await page.getByRole("button", { name: "Review" }).click();
  await page.getByRole("button", { name: "Take back the change of Price" }).focus();
  await page.keyboard.press("Enter");
  const first = page.getByRole("button", { name: /^Take back the change of Pneumo/ });
  await expect(first).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    page.locator("[data-slot=dialog-footer]").getByRole("button", { name: "Close" }),
  ).toBeFocused();
});

test("the focus goes to Close when Cancel goes under it", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Emptied");
  await page.getByRole("button", { name: "Cancel" }).focus();
  await page.evaluate(() => window.dispatchEvent(new Event("emptied")));
  await expect(
    page.locator("[data-slot=dialog-footer]").getByRole("button", { name: "Close" }),
  ).toBeFocused();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("long values wrap and fold", async ({ page }) => {
    await open(page, "Review");
    await page.getByRole("button", { name: "Review" }).click();
    await expect(page.getByRole("button", { name: "More" }).first()).toBeVisible();
    const wide = await page
      .locator("[data-slot=dialog-content]")
      .evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(wide).toBeLessThanOrEqual(0);
  });
});
