import { expect, test } from "@playwright/test";
import { brokenWords, openPiece } from "./page.js";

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

test("fits a phone with large text, and the number of people beside its buttons", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await openPiece(page, show);
  // A page round it keeps some room at its sides.
  await page.addStyleTag({ content: "html{font-size:200%}body{padding-inline:20px}" });
  const number = await page.getByRole("textbox", { name: "People" }).boundingBox();
  const more = await page.getByRole("button", { name: "One more person" }).boundingBox();
  if (!number || !more) throw new Error("Both should be there");
  expect(number.x + number.width).toBeLessThanOrEqual(more.x + 0.5);
  expect(more.width).toBeGreaterThanOrEqual(60);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("cuts no word of what a plan has on a phone with large text", { tag: "@engines" }, async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await openPiece(page, show);
  // A page round it keeps some room at its sides. The font is one with the same widths everywhere.
  await page.addStyleTag({
    content: "html{font-size:200%}body{padding-inline:20px}body *{font-family:Arial,sans-serif}",
  });
  const words = page
    .locator("[data-slot=choice-card]", { hasText: "Studio" })
    .locator("[data-slot=plan-picker-names], li");
  await expect(words.first()).toBeVisible();
  expect(await brokenWords(words)).toEqual([]);
});
