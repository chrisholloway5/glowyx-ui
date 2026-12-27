import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-focus-within");
const tag = "@engines";

const calls = (page: Page) => expect(page.getByTestId("calls"));
/** Longer than the hook waits. */
const settle = (page: Page) => page.waitForTimeout(150);

test("stays inside from field to field, by a press on a label and in a Select", { tag }, async ({
  page,
}) => {
  await open(page, "Page");
  await page.getByLabel("Day").click();
  await page.getByText("Month").click({ position: { x: 5, y: 10 }, delay: 120 });
  await expect(page.getByLabel("Month")).toBeFocused();
  await page.getByRole("combobox").click();
  await page.getByRole("option", { name: "No" }).click();
  await expect(page.getByRole("combobox")).toHaveText("No");
  await settle(page);
  await calls(page).toHaveText("enter");
  await page.getByTestId("text").click();
  await calls(page).toHaveText("enter leave");
  await expect(page.getByTestId("within")).toHaveText("false");
});

test("notices that the focused element was taken away", { tag }, async ({ page }) => {
  await open(page, "Page");
  await page.getByRole("button", { name: "Remove" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("within")).toHaveText("false");
  await calls(page).toHaveText(/^enter (gone|leave)$/);
});

test("counts a frame inside, and hears when it is left", async ({ page }) => {
  await open(page, "Page");
  await page.getByLabel("Day").click();
  await page.frameLocator("iframe").getByRole("button").click();
  await settle(page);
  await calls(page).toHaveText("enter");
  await page.getByRole("button", { name: "Save" }).click();
  await calls(page).toHaveText("enter leave");
});

test("tells the keyboard's focus from a press", async ({ page }) => {
  await open(page, "Page");
  const visible = expect(page.getByTestId("visible"));
  await page.getByRole("button", { name: "Save" }).click();
  await visible.toHaveText("false");
  // Not past the frame before it: Playwright's WebKit doesn't go back into one after a press.
  await page.getByRole("button", { name: "Remove" }).focus();
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("combobox")).toBeFocused();
  await visible.toHaveText("true");
  await page.getByTestId("text").click();
  await visible.toHaveText("false");
  await page.getByRole("combobox").click();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("within")).toHaveText("true");
});
