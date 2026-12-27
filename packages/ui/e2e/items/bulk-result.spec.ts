import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("bulk-result");

test("the focus goes to the next head once a group is gone", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Retry");
  await expect(page.getByRole("heading")).toBeFocused();
  await page.getByRole("button", { name: "Try these 2 again" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Locked, 1 record" })).toBeFocused();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("long causes and names wrap, open too", async ({ page }) => {
    await open(page, "Retry");
    await page.getByRole("button", { name: /^Pneumo/ }).click();
    await expect(page.getByRole("listitem")).toHaveCount(2);
    const wide = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(wide).toBeLessThanOrEqual(0);
  });
});
