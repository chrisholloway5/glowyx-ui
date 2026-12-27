import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "settings-account", show: "block" };

test("opens a field in place, closes it with Escape, and gives the focus back each time", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  for (const [button, field] of [
    ["Change your email address", "New email address"],
    ["Add an address", "New email address"],
    ["Change your phone number", "New phone number"],
  ] as const) {
    await page.getByRole("button", { name: button }).click();
    await expect(page.getByRole("textbox", { name: field })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: button })).toBeFocused();
  }
});

test("closes the list of countries first, and the field with the next Escape", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  await page.getByRole("button", { name: "Change your phone number" }).click();
  await page.getByRole("combobox", { name: /^Country/ }).click();
  await expect(page.getByPlaceholder("Find a country")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByPlaceholder("Find a country")).toBeHidden();
  await expect(page.getByRole("textbox", { name: "New phone number" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("textbox", { name: "New phone number" })).toBeHidden();
});

test("moves the focus to the address that waits, and counts until the mail can go out again", async ({
  page,
}) => {
  await openPiece(page, show);
  await page.getByRole("button", { name: "Change your email address" }).click();
  await page.getByLabel("New email address").fill("ada@tolmere.example");
  await page.keyboard.press("Enter");
  const waiting = page.getByRole("group", { name: "ada@tolmere.example is waiting" });
  await expect(waiting).toBeFocused();
  const again = waiting.getByRole("button", { name: /^Send again/ });
  await expect(again).toHaveAttribute("aria-disabled", "true");
  await expect(again).toContainText(/in 0:[0-3]\d/);
  await expect(
    page.getByText("This is a sample: nothing was sent or saved.").first(),
  ).toBeVisible();
});
