import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("deletion-check");

test("by keyboard: it starts on Cancel and goes to what is missing", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Move");
  await page.getByRole("button", { name: "Delete team" }).click();
  await expect(page.getByRole("button", { name: "Delete", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("radio", { name: "Delete along" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: "Move to another" })).toBeChecked();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("long names wrap", async ({ page }) => {
    await open(page, "Move");
    await page.getByRole("button", { name: "Delete team" }).click();
    await page.getByRole("button", { name: "Show examples" }).click();
    const wide = await page
      .locator("[data-slot=alert-dialog-viewport]")
      .evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(wide).toBeLessThanOrEqual(0);
  });
});
