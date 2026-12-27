import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "deals-board", show: "block" };
const menu = (page: Page, company: string) =>
  page.getByRole("button", { name: `Actions for ${company}` });
const stage = (page: Page, name: string) => page.getByRole("group", { name, exact: true });

test("a move that asks opens a field at the card, and Escape puts it back", async ({ page }) => {
  await openPiece(page, show);
  await menu(page, "Pinnock Fencing").click();
  await page.getByRole("menuitem", { name: "Move to Offer" }).click();
  const field = page.getByRole("textbox", { name: "Amount of the offer" });
  await expect(field).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(field).toHaveCount(0);
  await expect(menu(page, "Pinnock Fencing")).toBeFocused();
  await expect(stage(page, "First talk")).toContainText("Pinnock Fencing");
});

test("a move keeps the focus with its deal, and Won takes it off the board", async ({ page }) => {
  await openPiece(page, show);
  await menu(page, "Marsh & Fell Builders").click();
  await page.getByRole("menuitem", { name: "Move to First talk" }).click();
  await expect(stage(page, "First talk")).toContainText("Marsh & Fell Builders");
  await expect(menu(page, "Marsh & Fell Builders")).toBeFocused();
  await menu(page, "Nordwind").click();
  await page.getByRole("menuitem", { name: "Won" }).click();
  await expect(page.getByText("3 deals", { exact: true })).toBeFocused();
});

test("on a narrow screen one stage is shown at a time, and nothing goes sideways", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPiece(page, show);
  // The board has a button for each stage, which scrolls to it.
  await page.getByRole("button", { name: /^Agreed/ }).click();
  await expect(menu(page, "Marsh & Fell Builders")).toBeInViewport();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThan(1);
});
