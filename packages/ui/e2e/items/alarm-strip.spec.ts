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

test("marks one alarm for a double press and for a held key", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Several");
  const strip = page.getByRole("region", { name: "Alarms" });
  await strip.getByRole("button", { name: "Seen" }).dblclick();
  await expect(strip.getByText("Alarm 1", { exact: true })).toBeVisible();
  await strip.getByRole("button", { name: "Seen" }).focus();
  for (let i = 0; i < 4; i += 1) await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(strip.getByText("Alarm 2", { exact: true })).toBeVisible();
  await expect(strip).toHaveAttribute("data-state", "unseen");
});
