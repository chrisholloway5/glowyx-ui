import { expect, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("save-status");

test("leaving the field saves at once, and the retry keeps the focus until it has helped", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Name");
  await page.getByLabel("Name").fill("Ada Lovelace");
  await page.getByRole("button", { name: "Next" }).focus();
  // Long before the pause of a minute is over.
  await expect(page.locator("output")).toHaveText("Ada Lovelace");

  const retry = page.getByRole("button", { name: "Try again" });
  await retry.focus();
  await page.keyboard.press("Enter");
  await expect(retry).toHaveAttribute("aria-busy", "true");
  await expect(retry).toBeFocused();
  const sign = page.locator("[data-slot=save-status]");
  await expect(sign).toHaveAttribute("data-status", "saved");
  await expect(sign).toBeFocused();
});

test("the browser asks before a page with an unsaved change is closed", async ({ page }) => {
  await open(page, "Name");
  await page.getByLabel("Name").pressSequentially("!");
  const asked = page.waitForEvent("dialog");
  const left = page.reload().catch(() => {});
  const dialog = await asked;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.accept();
  await left;
});

test("the icon alone keeps one place in every state", async ({ page }) => {
  await open(page, "Icons");
  const words = page.locator("p > span:last-child");
  const starts = await words.evaluateAll((all) => all.map((el) => el.getBoundingClientRect().x));
  expect(new Set(starts).size).toBe(1);
});
