import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/date-range-picker.fixture");

const popup = (page: Page) => page.getByRole("dialog", { name: /dates/ });
const day = (page: Page, name: string) =>
  popup(page).getByRole("button", { name: new RegExp(`^\\w+, ${name}`) });

async function box(of: Locator) {
  // Its place once the popup has grown in.
  await of.evaluate((element) => Promise.all(element.getAnimations().map((it) => it.finished)));
  const at = await of.boundingBox();
  if (!at) throw new Error("It has no box.");
  return { ...at, right: at.x + at.width, bottom: at.y + at.height };
}

test("by keyboard alone: two days, and back at the field", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await page.getByTestId("stay").getByRole("button").focus();
  await page.keyboard.press("Enter");
  await expect(day(page, "10 December")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(popup(page)).toBeHidden();
  await expect(page.getByTestId("stay").getByRole("button")).toBeFocused();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator("output")).toHaveText("2026-12-17 2026-12-18");
});

test("a press on the end in the field, and the next day changes that end alone", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.getByTestId("stay").getByRole("button").click();
  await expect(popup(page)).toBeVisible();
  await page.getByTestId("stay").locator("[data-side=end] [data-type=day] input").click();
  await expect(popup(page)).toBeVisible();
  await day(page, "18 December").click();
  await expect(popup(page)).toBeHidden();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator("output")).toHaveText("2026-12-10 2026-12-18");
});

test("two months stand beside each other, and one with the presets above on a small phone", async ({
  page,
}) => {
  await open(page);
  const trigger = page.getByRole("combobox", { name: "Period" });
  await trigger.click();
  await expect(popup(page).getByRole("grid")).toHaveCount(2);
  await box(popup(page));
  const [first, second] = [
    await box(popup(page).getByRole("grid").first()),
    await box(popup(page).getByRole("grid").last()),
  ];
  expect(Math.abs(second.y - first.y)).toBeLessThan(2);
  expect(second.x).toBeGreaterThan(first.right);
  await page.keyboard.press("Escape");
  await expect(popup(page)).toBeHidden();

  await page.setViewportSize({ width: 320, height: 568 });
  await trigger.click();
  await expect(popup(page).getByRole("grid")).toHaveCount(1);
  const panel = await box(popup(page));
  expect(panel.x).toBeGreaterThanOrEqual(0);
  expect(panel.right).toBeLessThanOrEqual(320);
  // The footer stays in view while the rest scrolls.
  const apply = await box(page.getByRole("button", { name: "Apply" }));
  expect(apply.right).toBeLessThanOrEqual(panel.right);
  expect(apply.bottom).toBeLessThanOrEqual(Math.min(panel.bottom, 568));
  expect(await popup(page).evaluate((it) => it.scrollWidth - it.clientWidth)).toBe(0);
});
