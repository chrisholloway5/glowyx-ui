import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/time-picker.fixture", "body{margin:0}");

/** How far the middle of an option is from the middle of its list. */
const offCentre = (option: Locator) =>
  option.evaluate((node) => {
    const list = node.closest("[role=listbox]") as HTMLElement;
    const [a, b] = [node.getBoundingClientRect(), list.getBoundingClientRect()];
    return Math.abs(a.top + a.height / 2 - (b.top + b.height / 2));
  });

test("the list opens at the chosen time and leaves the page where it is", async ({ page }) => {
  await openPage(page);
  await page.getByRole("button", { name: "Change time, 14:30" }).click();
  const list = page.getByRole("listbox", { name: "Choose a time" });
  const chosen = list.getByRole("option", { name: "14:30" });
  await expect(chosen).toBeFocused();
  await expect.poll(() => offCentre(chosen)).toBeLessThanOrEqual(2);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.keyboard.type("1615");
  await expect(list.getByRole("option", { name: "16:15" })).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(list).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Change time, 16:15" })).toBeFocused();
});

test("the list follows what is typed in the field", async ({ page }) => {
  await openPage(page);
  const hour = page.getByRole("spinbutton").first();
  await hour.click();
  await page.keyboard.press("Alt+ArrowDown");
  const list = page.getByRole("listbox", { name: "Choose a time" });
  await expect(list).toBeVisible();
  await hour.click();
  await page.keyboard.type("08");
  const chosen = list.getByRole("option", { name: "08:30" });
  await expect(chosen).toHaveAttribute("aria-selected", "true");
  await expect.poll(() => offCentre(chosen)).toBeLessThanOrEqual(2);
  await page.keyboard.press("Escape");
  await expect(list).toHaveCount(0);
});

test("the columns stand side by side, and the arrow keys cross them", async ({ page }) => {
  await openPage(page);
  const trigger = page.getByRole("combobox", { name: "Alarm" });
  await trigger.click();
  const columns = page.locator("[data-slot=time-picker-column]");
  await expect(columns).toHaveCount(2);
  await expect(columns.first().getByRole("option", { name: "06" })).toBeFocused();
  const minute = columns.last().getByRole("option", { name: "42" });
  await expect.poll(() => offCentre(minute)).toBeLessThanOrEqual(2);
  await page.keyboard.press("ArrowRight");
  await expect(minute).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(trigger).toContainText("06:43");
  const [hours, minutes] = [
    await columns.first().boundingBox(),
    await columns.last().boundingBox(),
  ];
  // Within a pixel: the popup may still be growing.
  expect(Math.abs((minutes?.y ?? 0) - (hours?.y ?? 99))).toBeLessThan(1);
  expect(minutes?.x).toBeGreaterThan(hours?.x ?? 0);
  await page.keyboard.press("Enter");
  await expect(columns).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("three columns fit on a small phone with large text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openPage(page);
  await page.addStyleTag({ content: "html{font-size:200%}" });
  await page.getByRole("combobox", { name: "Medicine" }).click();
  const popup = page.getByRole("dialog", { name: "Choose a time" });
  await expect(popup).toHaveCSS("opacity", "1");
  const am = await popup.getByRole("option", { name: "AM" }).boundingBox();
  const box = await popup.boundingBox();
  expect((am?.x ?? 999) + (am?.width ?? 0)).toBeLessThanOrEqual((box?.x ?? 0) + (box?.width ?? 0));
});
