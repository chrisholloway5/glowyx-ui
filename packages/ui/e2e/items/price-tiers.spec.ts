import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/price-tiers.fixture");

test("a press anywhere in a row takes its step, and only that one", async ({ page }) => {
  await openPage(page);
  const rows = page.getByRole("row");
  for (const [row, quantity] of [
    [3, "50"],
    [1, "1"],
    [2, "10"],
  ] as const) {
    const box = await rows.nth(row).boundingBox();
    if (!box) throw new Error("The row isn't drawn.");
    await page.mouse.click(box.x + box.width - 6, box.y + box.height / 2);
    await expect(page.locator("output")).toHaveText(quantity);
    await expect(rows.nth(row)).toHaveAttribute("data-selected", "");
  }
});

test("the arrow keys go from step to step, and the row shows the focus", async ({ page }) => {
  await openPage(page);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("radio").first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("output")).toHaveText("10");
  await expect(page.getByRole("row").nth(2)).toHaveCSS("outline-style", "solid");
});
