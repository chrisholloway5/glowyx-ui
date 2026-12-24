import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("confirm");

const dialog = (page: Page) => page.getByRole("alertdialog");
const said = (page: Page) => page.getByRole("status");

test("a double click sends once, and the focus goes back", async ({ page }) => {
  await open(page, "Ask");
  const ask = page.getByRole("button", { name: "Ask" });
  await ask.click();
  await dialog(page).getByRole("button", { name: "Send" }).dblclick();
  // It still runs.
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toBeVisible();
  await expect(said(page)).toHaveText("true 1");
  await expect(dialog(page)).toHaveCount(0);
  await expect(ask).toBeFocused();
});

test("typing replaces a file's name and leaves its ending", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Ask");
  await page.getByRole("button", { name: "Rename" }).click();
  await expect(page.getByRole("textbox", { name: "Name" })).toBeFocused();
  await page.keyboard.type("plan");
  await page.keyboard.press("Enter");
  await expect(said(page)).toHaveText("plan.xlsx 0");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 480 } });

  test("a long name wraps, and a long list scrolls to the buttons", async ({ page }) => {
    await open(page, "Long");
    await page.getByRole("button", { name: "Delete" }).click();
    const field = page.getByRole("textbox");
    await expect(field).toBeFocused();
    const wide = await page
      .locator("[data-slot=alert-dialog-viewport]")
      .evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(wide).toBeLessThanOrEqual(0);
    const action = dialog(page).getByRole("button", { name: "Delete" });
    await action.click();
    await expect(dialog(page).getByRole("alert")).toBeVisible();
    // The field is brought back into view, with what is wrong under it.
    await expect(field).toBeFocused();
    await expect(field).toBeInViewport();
    // The form around the trigger, which is hidden from everybody while this is open.
    await expect(page.locator("output")).toHaveText("0");
  });
});
