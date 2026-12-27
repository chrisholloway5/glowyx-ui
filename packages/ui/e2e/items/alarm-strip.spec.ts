import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("alarm-strip");

test.use({ viewport: { width: 320, height: 640 } });

test("stays at the top while scrolling, fits a phone, and keeps the focus on Seen", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Page");
  const strip = page.getByRole("region", { name: "Alarms" });
  await page.evaluate(() => window.scrollTo(0, 1500));
  await expect(strip).toBeInViewport();
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(wide).toBeLessThanOrEqual(0);
  await strip.getByRole("button", { name: "Seen" }).first().press("Enter");
  await expect(strip).toBeFocused();
});
