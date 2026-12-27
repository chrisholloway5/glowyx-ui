import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "settings-plans", show: "block" };

test("adds seats and says today's sum on the button", { tag: "@engines" }, async ({ page }) => {
  await openPiece(page, show);
  const more = page.getByRole("button", { name: "One more person" });
  await more.click();
  await more.click();
  const pay = page.getByRole("button", { name: "Pay $21.60 and change" });
  await expect(pay).toBeVisible();
  await expect(page.getByText("$132.00 on July 15, 2026")).toBeVisible();
  await pay.click();
  await expect(
    page.getByText("This is a sample: nothing was paid or changed.").first(),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Change the plan" })).toBeFocused();
});

test("chooses a smaller plan with the arrow keys and lists what is over", {
  tag: "@engines",
}, async ({ page }) => {
  await openPiece(page, show);
  const studio = page.getByRole("radio", { name: /Studio/ });
  await studio.focus();
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("radio", { name: /Starter/ })).toBeChecked();
  await expect(page.getByText("9 people, and Starter holds 5")).toBeVisible();
  await expect(page.getByRole("button", { name: /^(Pay|Change)/ })).toHaveCount(0);
  await page.keyboard.press("ArrowDown");
  await expect(studio).toBeChecked();
  await expect(page.getByText("This is what you have now")).toBeVisible();
});

test("a refused card keeps the choice and says why", { tag: "@engines" }, async ({ page }) => {
  await openPiece(page, show);
  const seats = page.getByRole("textbox", { name: "People" });
  await seats.fill("13");
  await seats.press("Enter");
  await page.getByRole("button", { name: "Pay $43.20 and change" }).click();
  await expect(page.getByText("Your bank said no").first()).toBeVisible();
  await expect(seats).toHaveValue("13");
});
