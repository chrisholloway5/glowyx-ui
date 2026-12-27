import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./change-reason.fixture.js";

const open = fixture("../items/change-reason.fixture");

test.use({ viewport: { width: 320, height: 640 } });

test("scrolls a long old value inside, and fits 320 px", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Change address" }).click();
  const box = page.getByRole("group", { name: "Before: Address" });
  const size = await box.evaluate((each) => [each.scrollHeight, each.clientHeight]);
  expect(size[0]).toBeGreaterThan(size[1] ?? 0);
  await expect(box).toHaveAttribute("tabindex", "0");
  const dialog = page.getByRole("dialog");
  expect(await dialog.evaluate((each) => each.scrollWidth - each.clientWidth)).toBe(0);
});

test("starts on the first reason, though the long value before it can be scrolled", async ({
  page,
}) => {
  await open(page);
  const trigger = page.getByRole("button", { name: "Change address" });
  await trigger.click();
  await expect(page.getByRole("radio", { name: "They moved" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});

test("two questions of one press give the focus back to its button", async ({ page }) => {
  await open(page);
  const button = page.getByRole("button", { name: "Ask twice" });
  await button.click();
  await expect(page.getByRole("dialog", { name: "First?" })).toBeVisible();
  await expect(page.getByRole("textbox")).toBeFocused();
  await page.keyboard.press("Escape");
  const second = page.getByRole("dialog", { name: "Second?" });
  await expect(second).toBeVisible();
  await expect(second.getByRole("textbox")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(button).toBeFocused();
});
