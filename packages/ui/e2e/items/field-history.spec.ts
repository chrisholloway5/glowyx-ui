import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const render = fixture("../items/field-history.fixture");

for (const [name, width] of [
  ["popover", 900],
  ["sheet", 320],
] as const) {
  test(`as a ${name}, long values stay inside and the focus comes back`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    await render(page);
    const trigger = page.getByRole("button", { name: "History of Status" });
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("listitem")).toHaveCount(2);
    expect(
      await dialog
        .locator("[data-slot=field-history-list]")
        .evaluate((list) => list.scrollWidth - list.clientWidth),
    ).toBe(0);
    await dialog.getByRole("button", { name: /Bring back/ }).click();
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
}
