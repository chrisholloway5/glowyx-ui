import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./access-explainer.fixture.js";

const open = fixture("../items/access-explainer.fixture");

const over = () => document.documentElement.scrollWidth - window.innerWidth;

test("breaks long names on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  expect(await page.evaluate(over)).toBeLessThanOrEqual(0);
});

test("opens the other steps from the keyboard and keeps the focus", async ({ page }) => {
  await open(page);
  const more = page.getByRole("button", { name: "1 more was looked at" });
  await more.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Guests", { exact: true }).first()).toBeVisible();
  await expect(more).toBeFocused();
});

test("draws the line of the steps at the side where reading starts", async ({ page }) => {
  await open(page, { dir: "rtl" });
  const step = page.getByRole("listitem").first();
  const box = await step.boundingBox();
  const mark = await step.locator("[data-slot=access-explainer-mark]").boundingBox();
  expect((mark?.x ?? 0) + (mark?.width ?? 0)).toBeCloseTo((box?.x ?? 0) + (box?.width ?? 0), 0);
});
