import { expect, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("hold-notice");

test("more time by keyboard: the button goes, and the focus stays in the notice", async ({
  page,
}) => {
  await open(page, "States");
  const notice = page.locator("[data-slot=hold-notice]").nth(1);
  const height = (await notice.boundingBox())?.height;
  await notice.getByRole("button", { name: "Give me more time" }).focus();
  await page.keyboard.press("Enter");
  await expect(notice).toContainText("About 15 minutes left");
  await expect(notice.getByRole("button")).toHaveCount(0);
  await expect(notice.locator("[data-slot=hold-notice-text]")).toBeFocused();
  // What stands below it doesn't move.
  expect((await notice.boundingBox())?.height).toBe(height);
  // Tab goes on from there, and not from the top of the page.
  await page.keyboard.press("Tab");
  await expect(page.locator("[data-slot=hold-notice]").nth(2).getByRole("button")).toBeFocused();
});

test("a sticky bar stays in view and never covers the field that has the focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await open(page, "Sticky");
  const notice = page.locator("[data-slot=hold-notice]");
  await page.getByLabel("Guest 30").focus();
  await expect.poll(async () => (await notice.boundingBox())?.y).toBe(0);
  for (let i = 0; i < 12; i += 1) await page.keyboard.press("Shift+Tab");
  const field = await page.getByLabel("Guest 18").boundingBox();
  const bar = await notice.boundingBox();
  await expect(page.getByLabel("Guest 18")).toBeFocused();
  expect(field?.y).toBeGreaterThanOrEqual((bar?.y ?? 0) + (bar?.height ?? 999));
});
