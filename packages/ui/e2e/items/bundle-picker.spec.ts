import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/bundle-picker.fixture");

test("every plus sign ends a line with its item, and the last item has none", async ({ page }) => {
  await openPage(page);
  const items = page.locator("[data-slot=bundle-picker-item]");
  await expect(items).toHaveCount(5);
  const places = await items.evaluateAll((all) =>
    all.map((item) => {
      const plus = item.querySelector("[data-slot=bundle-picker-plus]") as HTMLElement;
      const picture = item.querySelector("[data-slot=bundle-picker-picture]") as HTMLElement;
      const [sign, box] = [plus.getBoundingClientRect(), picture.getBoundingClientRect()];
      return {
        shown: sign.width > 0,
        behind: sign.left >= box.right - 1,
        level: Math.abs(sign.top - box.top) < 1,
        top: Math.round(box.top),
      };
    }),
  );
  for (const { behind, level } of places.slice(0, -1))
    expect([behind, level]).toEqual([true, true]);
  expect(places.map(({ shown }) => shown)).toEqual([true, true, true, true, false]);
  // Two stand beside each other in 300px.
  expect(places[0]?.top).toBe(places[1]?.top);
  expect(places[2]?.top).toBeGreaterThan(places[1]?.top ?? 0);
});

test("with the keyboard, the button leads to the missing size, and then adds", async ({ page }) => {
  await openPage(page);
  await page.getByRole("button", { name: "Choose options" }).focus();
  await page.keyboard.press("Enter");
  const size = page.getByRole("combobox", { name: "Shade size" });
  await expect(size).toBeFocused();
  await expect(page.getByText("Choose an option first")).toBeVisible();
  await size.selectOption("s");
  await page.getByRole("button", { name: "Add 5 to cart" }).click();
  await expect(page.locator("output")).toHaveText("a b c d e");
});

test("a press on the picture takes an item out, and one on the link doesn't", async ({ page }) => {
  await openPage(page);
  await page.getByRole("link", { name: "Bulb" }).click();
  await expect(page.getByRole("checkbox", { name: /Bulb/ })).toBeChecked();
  await page.locator("[data-bundle-item=b] [data-slot=bundle-picker-picture]").click();
  await expect(page.getByRole("checkbox", { name: /Bulb/ })).not.toBeChecked();
  await expect(page.locator("[data-slot=bundle-picker-total]")).toContainText("€88.00");
});
