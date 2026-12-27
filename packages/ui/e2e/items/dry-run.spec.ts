import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("dry-run");

test("only the rows in view are in the page, and the guard takes the number as written", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Large");
  const rows = page.locator("[data-slot=virtual-list-item]");
  await expect(rows.first()).toBeVisible();
  expect(await rows.count()).toBeLessThan(60);
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  const field = page.getByRole("textbox", { name: "Type 1.200 to go on" });
  await expect(field).toBeFocused();
  await field.fill("1.200");
  await field.press("Enter");
  await expect(page.getByText("Started")).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("long names wrap", async ({ page }) => {
    await open(page, "Large");
    await expect(page.locator("[data-slot=virtual-list-item]").first()).toBeVisible();
    const wide = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(wide).toBeLessThanOrEqual(0);
  });
});
