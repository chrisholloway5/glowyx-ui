import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "settings-password", show: "block" };

test("sends the form from its button in the footer, and leaves a line with the focus", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  await page.getByLabel("Present password").fill("the old one");
  await page.getByLabel("New password").fill("otter gravel violin");
  await page.getByRole("button", { name: "Change password" }).click();
  const said = page.locator("p", { hasText: "This is a sample: nothing was changed or sent." });
  await expect(said).toBeFocused();
  await expect(page.getByLabel("New password")).toBeHidden();
});

test("goes back to the present one when it is wrong, with the new one still there", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  await page.getByLabel("Present password").fill("wrong");
  await page.getByLabel("New password").fill("otter gravel violin");
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Present password")).toBeFocused();
  await expect(page.getByLabel("New password")).toHaveValue("otter gravel violin");
});

test("keeps the button where it is while somebody types", async ({ page }) => {
  await openPiece(page, show);
  const button = page.getByRole("button", { name: "Change password" });
  const before = await button.boundingBox();
  for (const word of ["a", "abcabcabc", "ada.berg", "otter gravel violin"]) {
    await page.getByLabel("New password").fill(word);
    await page.waitForTimeout(200);
    expect((await button.boundingBox())?.y, word).toBe(before?.y);
  }
});
