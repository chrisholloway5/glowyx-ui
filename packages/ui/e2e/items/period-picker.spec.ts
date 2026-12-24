import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/period-picker.fixture");

const trigger = (page: Page) => page.getByRole("combobox", { name: "Period" });
const popup = (page: Page) => page.getByRole("dialog", { name: "Period" });

async function box(of: Locator) {
  // Its place once the popup has grown in.
  await of.evaluate((element) => Promise.all(element.getAnimations().map((it) => it.finished)));
  const at = await of.boundingBox();
  if (!at) throw new Error("It has no box.");
  return { ...at, right: at.x + at.width, bottom: at.y + at.height };
}

test("a comparison is switched on by keyboard and applied once", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await trigger(page).focus();
  const { height } = await box(trigger(page));
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("button", { name: /^Monday, 2 November 2026/ })).toBeFocused();
  await popup(page).getByRole("switch", { name: "Compare" }).focus();
  await page.keyboard.press("Space");
  await expect(popup(page).getByRole("radio", { name: "Period before" })).toBeChecked();
  await popup(page).getByRole("button", { name: "Apply" }).focus();
  await page.keyboard.press("Enter");
  await expect(popup(page)).toBeHidden();
  await expect(trigger(page)).toBeFocused();
  await expect(page.locator("output")).toHaveText(
    '{"start":"2026-11-02","end":"2026-11-08","compare":"previous-period"}',
  );
  // The comparison has a line of its own now.
  expect((await box(trigger(page))).height).toBeGreaterThan(height + 10);
});

test("the presets, the calendar and the comparison stand in a row, and below each other on a small phone", async ({
  page,
}) => {
  await open(page);
  await trigger(page).click();
  const parts = () => [
    popup(page).getByRole("radiogroup", { name: "Period" }),
    popup(page).getByRole("grid"),
    popup(page).getByRole("switch"),
  ];
  const [presets, grid, compare] = await Promise.all(parts().map(box));
  expect(grid?.x).toBeGreaterThan(presets?.right ?? 0);
  expect(compare?.x).toBeGreaterThan(grid?.right ?? 0);
  await page.keyboard.press("Escape");
  await expect(popup(page)).toBeHidden();

  await page.setViewportSize({ width: 320, height: 568 });
  await trigger(page).click();
  const [chips, month, below] = await Promise.all(parts().map(box));
  expect(month?.y).toBeGreaterThan(chips?.bottom ?? 0);
  expect(below?.y).toBeGreaterThan(month?.bottom ?? 0);
  const panel = await box(popup(page));
  expect(panel.right).toBeLessThanOrEqual(320);
  const apply = await box(page.getByRole("button", { name: "Apply" }));
  expect(apply.right).toBeLessThanOrEqual(panel.right);
  expect(apply.bottom).toBeLessThanOrEqual(Math.min(panel.bottom, 568));
  expect(await popup(page).evaluate((it) => it.scrollWidth - it.clientWidth)).toBe(0);
});

test("one line is as high as an input, and the comparison goes below where it has no room", async ({
  page,
}) => {
  await open(page);
  const button = page.getByRole("combobox", { name: "Dashboard" });
  const period = button.locator("[data-slot=period-picker-current]");
  const compared = button.locator("[data-slot=period-picker-compared]");
  await expect(compared).toBeVisible();
  expect((await box(compared)).x).toBeGreaterThan((await box(period)).right);
  expect((await box(button)).height).toBeCloseTo(32, 0);
  await page.setViewportSize({ width: 320, height: 568 });
  expect((await box(compared)).y).toBeGreaterThanOrEqual((await box(period)).bottom);
  expect((await box(compared)).bottom).toBeLessThan((await box(button)).bottom);
});
