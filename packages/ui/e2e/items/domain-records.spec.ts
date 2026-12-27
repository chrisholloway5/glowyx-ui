import { expect, test } from "@playwright/test";
import { openPiece } from "../pieces/page.js";

const show = { id: "domain-records", show: "domain-records-wrong-value" };

test("stands as a table where there is room, and entry under entry on a phone", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await openPiece(page, show);
  const cells = page.getByRole("row").nth(1).getByRole("cell");
  const tops = async () =>
    Promise.all([0, 1].map(async (at) => Math.round((await cells.nth(at).boundingBox())?.y ?? 0)));
  const [first, second] = await tops();
  expect(second).toBe(first);
  await page.setViewportSize({ width: 320, height: 800 });
  const [above, below] = await tops();
  expect(below).toBeGreaterThan(above as number);
  await expect(page.getByRole("table")).toBeVisible();
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(over).toBeLessThanOrEqual(0);
  await expect(page.getByText("Put a dot after the last letter", { exact: false })).toBeVisible();
});

test("the focus stays on a copy button that was pressed with a key", async ({ page }) => {
  await openPiece(page, show);
  const button = page.getByRole("button", { name: "Copy the value of the TXT entry" });
  await button.press("Enter");
  await expect(button).toBeFocused();
});
