import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "settings-notifications", show: "block" };

test("saves a tick with the keyboard, and keeps the focus on it in the table and in the list", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const tick = page.getByRole("checkbox", { name: "Mail: Somebody answers my note" });
    const was = await tick.isChecked();
    await tick.focus();
    await page.keyboard.press("Space");
    await expect(tick).toBeChecked({ checked: !was });
    await expect(page.getByText("This is a sample: nothing was saved.").first()).toBeVisible();
    await expect(tick).toBeFocused();
  }
});

test("brings back a tick that wasn't saved, and says so in its row", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const tick = page.getByRole("checkbox", { name: "Mail: Tips, once a month" });
  await tick.click();
  await expect(tick).toBeChecked();
  await expect(page.getByText("That wasn’t saved. Try again.").last()).toBeVisible();
  await expect(tick).not.toBeChecked();
});

test("keeps the times of quiet hours, also when their switch goes off and on", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const from = page.getByRole("spinbutton", { name: /hour/i }).first();
  await from.focus();
  await page.keyboard.press("ArrowUp");
  const hour = await from.getAttribute("aria-valuenow");
  const quiet = page.getByRole("switch", { name: "Quiet hours" });
  await quiet.click();
  await expect(page.getByText("Every day", { exact: true })).toBeHidden();
  await quiet.click();
  await expect(from).toHaveAttribute("aria-valuenow", hour ?? "");
  await page.getByRole("button", { name: "Save times" }).click();
  await expect(page.getByText("This is a sample: nothing was saved.").first()).toBeVisible();
});
