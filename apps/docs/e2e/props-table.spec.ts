import { expect, test } from "@playwright/test";

test("a props table is a Tab stop, with its name, only while it scrolls", async ({ page }) => {
  // The sidebar leaves the table less than its smallest width here.
  await page.setViewportSize({ width: 800, height: 800 });
  await page.goto("/docs/components/button/");
  const box = page.getByRole("group", { name: "Button props" });
  await expect(box).toHaveAttribute("tabindex", "0");
  await box.press("ArrowRight");
  await expect.poll(() => box.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(box).toHaveCount(0);
  await expect(page.getByRole("table", { name: "Button props" }).locator("..")).not.toHaveAttribute(
    "tabindex",
  );
});
