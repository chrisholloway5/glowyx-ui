import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("weekday-picker");
const engines = { tag: "@engines" };

test("keeps the week in one row on a small phone", engines, async ({ page }) => {
  await open(page, "Narrow");
  const boxes = await page.locator("[data-slot=weekday-picker-day]").evaluateAll((days) =>
    days.map((day) => {
      const { top, width, height, right } = day.getBoundingClientRect();
      return { top, width, height, right, cut: day.scrollWidth > day.clientWidth + 1 };
    }),
  );
  expect(boxes).toHaveLength(7);
  expect(new Set(boxes.map((box) => Math.round(box.top))).size).toBe(1);
  const room = await page.locator("#room").boundingBox();
  for (const box of boxes) {
    expect(box.width).toBeGreaterThanOrEqual(24);
    expect(box.height).toBeGreaterThanOrEqual(24);
    expect(box.cut).toBe(false);
    expect(box.right).toBeLessThanOrEqual((room?.x ?? 0) + 256.5);
  }
});

test("wraps whole names instead of scrolling sideways", engines, async ({ page }) => {
  await open(page, "Long");
  const room = page.locator("#room");
  expect(await room.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  const tops = await page
    .locator("[data-slot=weekday-picker-day]")
    .evaluateAll((days) => days.map((day) => Math.round(day.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBeGreaterThan(1);
});

test("moves with the arrows, and holds the form back without a day", engines, async ({ page }) => {
  await open(page, "InField");
  await page.getByRole("button", { name: "Save" }).click();
  // The form was held back, and the focus went to the first day.
  const day = (name: string) => page.getByRole("button", { name });
  await expect(day("Monday")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Space");
  await expect(day("Tuesday")).toHaveAttribute("aria-pressed", "true");
  await expect(day("Monday")).toHaveAttribute("aria-pressed", "false");
});
