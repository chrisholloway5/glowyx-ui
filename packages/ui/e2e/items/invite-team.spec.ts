import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "invite-team", show: "block" };

test("takes addresses from the keyboard, sends the good ones and keeps the wrong one", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const field = page.getByRole("textbox", { name: "Email addresses" });
  await field.focus();
  await page.keyboard.type("mara@example.com,theo@example.com,kofi@harbour");
  await page.keyboard.press("Enter");
  await expect(
    page.getByText("There aren’t enough seats. 2 more cost $24.00 a month"),
  ).toBeVisible();
  // The field is empty now, so this sends.
  await page.keyboard.press("Enter");
  await expect(page.getByText("This is a sample: no mail was sent").first()).toBeVisible();
  await expect(page.locator("[data-slot=tags-input-tag]")).toHaveCount(1);
  await expect(field).toBeFocused();
});

test("makes a link, says how long it works, and turns it off", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  await page.getByRole("combobox", { name: "Whoever joins comes as" }).click();
  await page.getByRole("option", { name: "Guest" }).click();
  await page.getByRole("button", { name: "Make a link" }).click();
  await expect(page.getByRole("heading", { name: "Or share a link" })).toBeFocused();
  await expect(page.getByText(/Whoever joins comes as Guest\. It works until/)).toBeVisible();
  await page.getByRole("button", { name: "Turn the link off" }).click();
  await expect(page.getByRole("button", { name: "Make a link" })).toBeVisible();
});
