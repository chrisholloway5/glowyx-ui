import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("mute-window");

test.use({ viewport: { width: 320, height: 640 } });

test("asks why, mutes, and says until when", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Flow");
  await page.getByRole("button", { name: "Mute pumps" }).press("Enter");
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Mute", exact: true }).click();
  const why = dialog.getByRole("textbox", { name: "Why" });
  await expect(why).toBeFocused();
  await why.fill("Planned work");
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(wide).toBeLessThanOrEqual(0);
  await dialog.getByRole("button", { name: "Mute", exact: true }).click();
  await expect(page.getByText(/^Quiet until /)).toBeVisible();
  await expect(dialog).toBeHidden();
});
