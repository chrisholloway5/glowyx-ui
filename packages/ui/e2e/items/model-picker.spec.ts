import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("model-picker");

test("the keys go through the models, into the effort and back to the button", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Effort");
  const trigger = page.getByRole("combobox", { name: "Model: Harbour" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const search = page.getByRole("combobox", { name: "Search models" });
  await expect(search).toBeFocused();
  await expect(page.getByRole("option", { name: "Harbour" })).toHaveAttribute(
    "data-highlighted",
    "",
  );
  // The model that can't be used is reached on the way up, and Enter doesn't choose it.
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("option", { name: "Atlas" })).toHaveAttribute("data-highlighted", "");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Model" })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("radio", { name: "Low" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "High" })).toBeChecked();
  await expect(page.getByText("Up to a minute.")).toBeVisible();
  await expect(page.getByText("A few seconds.")).toBeHidden();
  await page.keyboard.press("Shift+Tab");
  await expect(search).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("on a phone it is a sheet along the lower edge", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 640 });
  await open(page, "Effort");
  await page.getByRole("combobox", { name: "Model: Harbour" }).click();
  const sheet = page.getByRole("dialog", { name: "Model" });
  await expect
    .poll(async () => {
      const box = await sheet.boundingBox();
      return box && [box.x, box.width, Math.round(box.y + box.height)];
    })
    .toEqual([0, 390, 640]);
  // A press beside it closes it, and reaches nothing behind it.
  await page.mouse.click(200, 100);
  await expect(sheet).toHaveCount(0);
});
