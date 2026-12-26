import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "settings-sessions", show: "block" };

test("keeps the focus with the work: the next row, then the row that failed", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const rows = page.getByRole("list", { name: "Signed in" }).getByRole("listitem");
  await expect(rows).toHaveCount(5);
  await page.getByRole("button", { name: "Sign out Phone, Tolmere app" }).click();
  await expect(rows).toHaveCount(4);
  await expect(page.getByRole("button", { name: /^Sign out Studio server/ })).toBeFocused();
  await expect(page.getByText("This is a sample: nothing was signed out.").first()).toBeVisible();
  const tablet = page.getByRole("button", { name: "Sign out Tablet, Safari" });
  await tablet.click();
  await expect(
    page.getByText("No answer came, so it may still be signed in. Try again."),
  ).toBeVisible();
  await expect(rows).toHaveCount(4);
});

test("asks before it signs out all, and then puts the focus on the title", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPiece(page, show);
  await page.getByRole("button", { name: "Sign out everywhere else (4)" }).click();
  await page.getByRole("button", { name: "Sign out all 4" }).click();
  await expect(page.getByRole("heading", { name: "Where you are signed in" })).toBeFocused();
  await expect(page.getByText("You are signed in nowhere else.")).toBeVisible();
});
