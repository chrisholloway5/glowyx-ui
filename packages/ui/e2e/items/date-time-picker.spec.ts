import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/date-time-picker.fixture");

const popup = (page: Page) => page.getByRole("dialog", { name: "Choose date and time" });
const buttonOf = (page: Page, id: string) =>
  page.getByTestId(id).getByRole("button", { name: /date and time/ });

async function box(of: Locator) {
  // Its place once the popup has grown in.
  await of.evaluate((element) => Promise.all(element.getAnimations().map((it) => it.finished)));
  const at = await of.boundingBox();
  if (!at) throw new Error("It has no box.");
  return { ...at, right: at.x + at.width, bottom: at.y + at.height };
}

test("by keyboard alone: open, choose a day and a time, and be back at the field", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.getByText("Start", { exact: true }).click();
  await page.keyboard.press("Alt+ArrowDown");
  await expect(page.getByRole("button", { name: /10 December 2026, selected/ })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  // The day alone doesn't close it: the time comes next.
  await expect(page.getByRole("button", { name: /17 December 2026, selected/ })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("option", { name: "14:30" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(popup(page)).toBeHidden();
  await expect(buttonOf(page, "start")).toBeFocused();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator("output")).toHaveText("2026-12-17T14:45 2026-12-10T14:30:00Z");
});

test("one goes on typing while the panel is open, and it follows", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await buttonOf(page, "start").click();
  await expect(popup(page)).toBeVisible();
  await page.getByTestId("start").locator("[data-type=day] input").click();
  await page.keyboard.type("300420270915");
  await expect(page.getByRole("grid", { name: "April 2027" })).toBeVisible();
  await expect(page.getByRole("option", { name: "09:15" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(popup(page)).toBeVisible();
});

test("a zone from the list inside the popup leaves the popup open", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  await buttonOf(page, "call").click();
  await popup(page).getByRole("combobox", { name: "Time zone" }).click();
  await page.keyboard.type("New York");
  await page
    .getByRole("option", { name: /New York/ })
    .first()
    .click();
  await expect(popup(page)).toBeVisible();
  await popup(page).getByRole("button", { name: "Done" }).click();
  await expect(popup(page)).toBeHidden();
  await page.getByRole("button", { name: "Save" }).click();
  // Still half past two on the clock, which is five hours later there.
  await expect(page.locator("output")).toHaveText("2026-12-10T14:30 2026-12-10T19:30:00Z");
});

test("is as high as a Date Field, also where the page sets the height of its fields", async ({
  page,
}) => {
  await open(page);
  const high = page.getByTestId("high");
  const date = await box(high.locator("[data-slot=date-field]"));
  const both = await box(high.locator("[data-slot=date-time-picker-field]"));
  expect(date.height).toBe(52);
  expect(both.height).toBe(52);
});

test("the times stand beside the calendar, as high as it is", async ({ page }) => {
  await open(page);
  for (const id of ["start", "end"]) {
    const trigger = page.getByTestId(id).locator("[aria-haspopup=dialog]");
    await trigger.click();
    await box(popup(page));
    const calendar = await box(popup(page).locator("[data-slot=calendar]"));
    const times = await box(popup(page).locator("[data-slot=date-time-picker-times]"));
    expect(times.x).toBeGreaterThanOrEqual(calendar.right);
    expect(Math.abs(times.height - calendar.height)).toBeLessThanOrEqual(1);
    for (const chosen of await popup(page).locator("[role=option][data-selected]").all()) {
      const at = await box(chosen);
      expect(at.y).toBeGreaterThanOrEqual(times.y);
      expect(at.bottom).toBeLessThanOrEqual(times.bottom);
    }
    await page.keyboard.press("Escape");
    await expect(popup(page)).toBeHidden();
  }
});

test("on a small phone the times are a row, with the chosen one in view and the buttons in reach", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page);
  await buttonOf(page, "start").click();
  const panel = await box(popup(page));
  expect(panel.x).toBeGreaterThanOrEqual(0);
  expect(panel.right).toBeLessThanOrEqual(320);
  const calendar = await box(popup(page).locator("[data-slot=calendar]"));
  const chosen = await box(page.getByRole("option", { name: "14:30" }));
  const next = await box(page.getByRole("option", { name: "14:45" }));
  expect(chosen.y).toBeGreaterThanOrEqual(calendar.bottom);
  expect(next.x).toBeGreaterThanOrEqual(chosen.right);
  // In the middle, though the popup was still growing in when the row was scrolled.
  expect(Math.abs(chosen.x + chosen.width / 2 - 160)).toBeLessThanOrEqual(8);
  const done = await box(page.getByRole("button", { name: "Done" }));
  expect(done.bottom).toBeLessThanOrEqual(Math.min(panel.bottom, 568));
});

test("columns on a small phone fit too, and a press outside drops the draft", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page);
  const trigger = page.getByTestId("end").locator("[aria-haspopup=dialog]");
  await trigger.click();
  const panel = await box(popup(page));
  expect(panel.right).toBeLessThanOrEqual(320);
  const apply = await box(page.getByRole("button", { name: "Apply" }));
  expect(apply.right).toBeLessThanOrEqual(panel.right);
  expect(apply.bottom).toBeLessThanOrEqual(Math.min(panel.bottom, 568));
  await page.getByRole("button", { name: /30 December/ }).click();
  await page.mouse.click(2, 2);
  await expect(popup(page)).toBeHidden();
  await expect(trigger).toHaveText("24 Dec 2026, 14:30");
});
