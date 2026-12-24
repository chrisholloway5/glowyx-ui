import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("wishlist-button");
const engines = { tag: "@engines" };

test(
  "goes by Tab from the heart into the note, and back to it on Escape",
  engines,
  async ({ page }) => {
    await open(page, "Menu");
    const heart = page.getByRole("button", { name: "Save Enamel pot" });
    await heart.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toContainText("Saved to Kitchen");
    await expect(heart).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Change" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toContainText("Save Enamel pot to");
    await expect(page.getByRole("checkbox", { name: /Kitchen/ })).toBeChecked();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(heart).toBeFocused();
  },
);

test(
  "goes on by Tab to the button with the lists while no note is open",
  engines,
  async ({ page }) => {
    await open(page, "Menu");
    await page.getByRole("button", { name: "Save Enamel pot" }).focus();
    await page.keyboard.press("Tab");
    const more = page.getByRole("button", { name: "Choose lists for Enamel pot" });
    await expect(more).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toContainText("Save Enamel pot to");
    await page.keyboard.press("Escape");
    await expect(more).toBeFocused();
  },
);

test("takes the note away by itself, but not from under the pointer", async ({ page }) => {
  await page.clock.install();
  await open(page, "Menu");
  await page.getByRole("button", { name: "Save Enamel pot" }).click();
  const note = page.getByRole("dialog");
  await note.hover();
  await page.clock.runFor(20_000);
  await expect(note).toBeVisible();
  await page.mouse.move(2, 2);
  await page.clock.runFor(8000);
  await expect(note).toBeHidden();
});

test("saves in a card without following the card's link", engines, async ({ page }) => {
  await open(page, "InCard");
  await page.getByRole("button", { name: "Save Linen shirt" }).click();
  await expect(page.getByRole("button", { name: "Save Linen shirt", pressed: true })).toBeVisible();
  expect(page.url()).not.toContain("followed");
});

test("shows a failure outside a box that cuts off, and keeps its width", async ({ page }) => {
  await open(page, "Failing");
  const button = page.getByRole("button", { name: /Linen shirt/ });
  const width = (await button.boundingBox())?.width;
  await button.click();
  const note = page.getByRole("dialog");
  await expect(note).toContainText("Not saved. Try again.");
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute("aria-pressed", "false");
  expect((await button.boundingBox())?.width).toBe(width);
  // Nothing lies over it, and no box cuts it off.
  await note.getByText("Not saved").click();
});
