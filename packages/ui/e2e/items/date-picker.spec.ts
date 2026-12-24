import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/date-picker.fixture");

const field = (page: Page, id: string) => page.getByTestId(id).locator("[data-slot=date-field]");
const popup = (page: Page) => page.getByRole("dialog", { name: "Choose a date" });

async function box(of: Locator) {
  // Its place once the popup has grown in.
  await of.evaluate((element) => Promise.all(element.getAnimations().map((it) => it.finished)));
  const at = await of.boundingBox();
  if (!at) throw new Error("It has no box.");
  return { ...at, right: at.x + at.width, bottom: at.y + at.height };
}

test("by keyboard alone: open, choose, and be back at the field", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await page.getByText("Day", { exact: true }).click();
  await page.keyboard.press("Alt+ArrowDown");
  await expect(page.getByRole("button", { name: /10 December 2026, selected/ })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(popup(page)).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Change date, Thursday, 17 December 2026" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator("output")).toHaveText("2026-12-17");
});

test("one goes on typing while the calendar is open, and a press elsewhere closes it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.getByTestId("day").getByRole("button").click();
  await expect(popup(page)).toBeVisible();
  await field(page, "day").locator("[data-type=day] input").click();
  await page.keyboard.type("30042027");
  await expect(page.getByRole("grid", { name: "April 2027" })).toBeVisible();
  await expect(popup(page)).toBeVisible();
  // Tab goes on to the button and from there into the calendar.
  await field(page, "day").locator("[data-type=year] input").focus();
  await page.keyboard.press("Tab");
  await expect(field(page, "day").getByRole("button")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: /30 April 2027, selected/ })).toBeFocused();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(popup(page)).toBeHidden();
  await expect(page.locator("output")).toHaveText("2027-04-30");
});

test("the popup begins where the field begins, in both directions", async ({ page }) => {
  await open(page);
  await page.getByTestId("day").getByRole("button").click();
  let [frame, panel] = [await box(field(page, "day")), await box(popup(page))];
  expect(Math.abs(panel.x - frame.x)).toBeLessThanOrEqual(1);
  expect(panel.y).toBeGreaterThanOrEqual(frame.bottom);
  await page.keyboard.press("Escape");
  await expect(popup(page)).toBeHidden();
  await page.getByTestId("rtl").getByRole("button").click();
  [frame, panel] = [await box(field(page, "rtl")), await box(popup(page))];
  expect(Math.abs(panel.right - frame.right)).toBeLessThanOrEqual(1);
});

test("on a small phone the popup is whole, and a press outside drops the draft", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page);
  const trigger = page.getByRole("combobox", { name: "End" });
  await trigger.click();
  const panel = await box(popup(page));
  expect(panel.x).toBeGreaterThanOrEqual(0);
  expect(panel.right).toBeLessThanOrEqual(320);
  const apply = await box(page.getByRole("button", { name: "Apply" }));
  expect(apply.right).toBeLessThanOrEqual(panel.right);
  // The calendar scrolls behind the footer where the screen is too low for both.
  expect(apply.bottom).toBeLessThanOrEqual(Math.min(panel.bottom, 568));
  await page.getByRole("button", { name: /30 December/ }).click();
  await page.mouse.click(2, 2);
  await expect(popup(page)).toBeHidden();
  await expect(trigger).toHaveText("24 Dec 2026");
});
