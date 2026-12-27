import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-file-picker");
const note = { name: "note.txt", mimeType: "text/plain", buffer: Buffer.from("a") };

for (const [place, role] of [
  ["Dialog", "dialog"],
  ["Popover", "dialog"],
] as const) {
  test(`opens from a button in a ${place}, which stays open @engines`, async ({ page }) => {
    await open(page, "Places");
    await page.getByRole("button", { name: place, exact: true }).click();
    const button = page.getByRole("button", { name: "Attach here" });
    const asked = page.waitForEvent("filechooser");
    await button.click();
    const chooser = await asked;
    await expect(page.getByRole(role)).toBeVisible();
    await expect(button).toBeFocused();
    await chooser.setFiles(note);
    // Not by its role: a dialog hides the page behind it.
    await expect(page.locator("output")).toHaveText("note.txt");
    await expect(page.getByRole(role)).toBeVisible();
    await expect(page.locator("input[type=file]")).toHaveCount(0);
  });
}

test("opens from the item of a menu, which closes with the press @engines", async ({ page }) => {
  await open(page, "Places");
  await page.getByRole("button", { name: "Menu" }).click();
  const asked = page.waitForEvent("filechooser");
  await page.getByRole("menuitem", { name: "Attach here" }).click();
  await (await asked).setFiles(note);
  await expect(page.getByRole("status")).toHaveText("note.txt");
  await expect(page.getByRole("button", { name: "Menu" })).toBeFocused();
});

test("knows the event for a dialog that was closed @engines", async ({ page }) => {
  await open(page, "Places");
  await page.getByRole("button", { name: "Popover" }).click();
  const asked = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Attach here" }).click();
  await asked;
  await page.locator("input[type=file]").dispatchEvent("cancel");
  await expect(page.getByRole("status")).toHaveText("no choice");
  await expect(page.locator("input[type=file]")).toHaveCount(0);
});
