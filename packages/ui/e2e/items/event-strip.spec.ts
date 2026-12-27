import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/event-strip.fixture");

test("stands each name beside its row, and a pointer finds that row", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page);
  const names = page.locator("[data-slot=event-strip-name]");
  const rows = page.locator("[data-slot=event-strip-row]");
  for (const i of [0, 1, 2]) {
    const name = await names.nth(i).boundingBox();
    const row = await rows.nth(i).boundingBox();
    expect(Math.abs((name?.y ?? 0) - (row?.y ?? 99))).toBeLessThan(1);
  }
  const second = await rows.nth(1).boundingBox();
  await page.mouse.move((second?.x ?? 0) + 40, (second?.y ?? 0) + (second?.height ?? 0) / 2);
  await expect(rows.nth(1)).toHaveAttribute("data-active", "");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
