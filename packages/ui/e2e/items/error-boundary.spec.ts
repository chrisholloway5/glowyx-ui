import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("error-boundary");

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

for (const scene of ["Section", "Inline"]) {
  test(`${scene}: a keyboard goes on from the place that broke, and from what is back`, async ({
    page,
  }) => {
    await open(page, scene);
    await button(page, "Break").focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("[data-slot=error-fallback]")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(button(page, "Try again")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("[data-slot=error-boundary-return]")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(button(page, "Break")).toBeFocused();
    // What said that it is back has gone, so nobody comes by it again.
    await expect(page.locator("[data-slot=error-boundary-return]")).toHaveCount(0);
    await page.keyboard.press("Shift+Tab");
    await expect(button(page, "Before")).toBeFocused();
  });
}

test("a whole page moves the focus to its title", async ({ page }) => {
  await open(page, "Page");
  await button(page, "Break").click();
  await expect(page.getByRole("heading", { name: "Something went wrong" })).toBeFocused();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 600 } });

  for (const scene of ["Section", "Page"]) {
    test(`${scene}: a long id and a long stack make nothing wider`, async ({ page }) => {
      await open(page, scene);
      await button(page, "Break").click();
      await button(page, "Details").click();
      await expect(page.locator("[data-slot=error-fallback-stack]")).toContainText("on purpose");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        320,
      );
    });
  }
});
