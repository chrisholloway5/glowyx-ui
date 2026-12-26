import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/axis-range.fixture");

const range = (page: Page, name: string) => page.getByRole("group", { name });
const told = (page: Page, name: string) => page.locator(`[data-range="${name}"]`);
const boxOf = async (page: Page, name: string) => {
  const box = await range(page, name).boundingBox();
  if (!box) throw new Error(`${name} has no box.`);
  return box;
};
/** Where a share of a standing axis is, from 0 at the bottom. */
const onAxis = async (page: Page, name: string, share: number) => {
  const box = await boxOf(page, name);
  return [box.x + box.width / 2, box.y + box.height * (1 - share)] as const;
};

test("a drag draws a range on round values, and Escape brings the old one back", async ({
  page,
}) => {
  await open(page);
  await page.mouse.move(...(await onAxis(page, "Weight", 0.25)));
  await page.mouse.down();
  await page.mouse.move(...(await onAxis(page, "Weight", 0.5)));
  // A pixel is 10 g, so it goes by 20 g.
  await expect(told(page, "Weight")).toHaveText("500 to 1000");
  await page.mouse.up();
  await expect(page.getByRole("slider", { name: "Weight, at most" })).toBeFocused();

  await page.mouse.move(...(await onAxis(page, "Price", 0.7)));
  await page.mouse.down();
  await page.mouse.move(...(await onAxis(page, "Price", 0.9)), { steps: 4 });
  await expect(told(page, "Price")).toHaveText("30 to 90");
  await page.keyboard.press("Escape");
  await expect(told(page, "Price")).toHaveText("30 to 70");
  await page.mouse.up();
  await expect(told(page, "Price")).toHaveText("30 to 70");

  await page.mouse.click(...(await onAxis(page, "Price", 0.95)));
  await expect(told(page, "Price")).toHaveText("all");
});

test("both grips are reached by Tab and moved by the arrow keys", async ({ page }) => {
  await open(page);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("slider", { name: "Weight, at least" })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(told(page, "Weight")).toHaveText("20 to 2000");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("slider", { name: "Weight, at most" })).toBeFocused();
  await page.keyboard.press("PageDown");
  await expect(told(page, "Weight")).toHaveText("20 to 1800");
});

test("two values near each other don't cover each other", async ({ page }) => {
  await open(page);
  const values = (name: string) =>
    range(page, name)
      .locator('[data-slot="axis-range-value"]')
      .evaluateAll((all) =>
        all.map((el) => {
          const { left, right, top, bottom } = el.getBoundingClientRect();
          return { left, right, top, bottom };
        }),
      );
  const [upper, lower] = await values("Near");
  expect(upper?.bottom ?? 1).toBeLessThanOrEqual((lower?.top ?? 0) + 0.5);
  const [left, right] = await values("Battery");
  expect(left?.right ?? 1).toBeLessThanOrEqual((right?.left ?? 0) + 0.5);
  // Nor do they leave the axis.
  const axis = await boxOf(page, "Battery");
  expect(right?.right ?? 999).toBeLessThanOrEqual(axis.x + axis.width + 0.5);
});
