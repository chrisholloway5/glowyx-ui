import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./change-reason.fixture.js";

const open = fixture("../items/change-reason.fixture");

test.use({ viewport: { width: 320, height: 640 } });

test("scrolls a long old value inside, and fits 320 px", async ({ page }) => {
  await open(page);
  const box = page.getByRole("group", { name: "Before: Address" });
  const size = await box.evaluate((each) => [each.scrollHeight, each.clientHeight]);
  expect(size[0]).toBeGreaterThan(size[1] ?? 0);
  await expect(box).toHaveAttribute("tabindex", "0");
  const dialog = page.getByRole("dialog");
  expect(await dialog.evaluate((each) => each.scrollWidth - each.clientWidth)).toBe(0);
});
