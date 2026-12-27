import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/object-diff.fixture");

test("long keys and values break at 320 px, also nested in a tree", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page);
  await expect(page.getByText("changed, not shown")).toBeVisible();
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(over).toBeLessThanOrEqual(0);
});

test("the switch is used with a key and shows what is the same", async ({ page }) => {
  await open(page);
  const only = page.getByRole("switch", { name: "Only what changed" });
  await only.press("Space");
  await expect(page.getByText("total: 4")).toBeVisible();
  await expect(only).toBeFocused();
});
