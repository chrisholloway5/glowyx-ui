import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("session-timeout");

const warning = (page: Page) => page.getByRole("alertdialog");
const stay = (page: Page) => warning(page).getByRole("button", { name: "Stay signed in" });

test("gives the field its focus and its caret back", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Typing");
  const notes = page.getByRole("textbox", { name: "Notes" });
  await notes.click();
  await page.keyboard.type("Room 12");
  await page.keyboard.press("ArrowLeft");
  await expect(stay(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(warning(page)).toHaveCount(0);
  await expect(notes).toBeFocused();
  await page.keyboard.type("0");
  await expect(notes).toHaveValue("Room 102");
});

for (const way of ["button", "Escape"] as const) {
  test(`leaves the dialog under it open, by the ${way}`, async ({ page }) => {
    await open(page, "OverDialog");
    await page.getByRole("button", { name: "New order" }).click();
    const name = page.getByRole("textbox", { name: "Name" });
    await name.fill("Mira");
    await expect(stay(page)).toBeFocused();
    if (way === "button") await stay(page).click();
    else await page.keyboard.press("Escape");
    await expect(warning(page)).toHaveCount(0);
    await expect(page.getByRole("dialog", { name: "Order" })).toBeVisible();
    await expect(name).toHaveValue("Mira");
    await expect(name).toBeFocused();
  });
}

test("closes in the other tab when somebody stays in this one", async ({ page, context }) => {
  const other = await context.newPage();
  await open(page, "Tabs");
  await open(other, "Tabs");
  await expect(warning(page)).toBeVisible();
  await expect(warning(other)).toBeVisible();
  await stay(page).click();
  await expect(warning(page)).toHaveCount(0);
  await expect(warning(other)).toHaveCount(0);
});

test("stays when the time is over, and signs in again", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await open(page, "Over");
  await expect(stay(page)).toBeFocused();
  const signIn = warning(page).getByRole("button", { name: "Sign in again" });
  await expect(signIn).toBeFocused({ timeout: 8000 });
  const box = await warning(page).boundingBox();
  expect(box?.x).toBeGreaterThanOrEqual(0);
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320);
  await page.keyboard.press("Escape");
  await expect(warning(page)).toBeVisible();
  await signIn.click();
  await expect(warning(page)).toHaveCount(0);
});
