import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("time-range-field");
const engines = { tag: "@engines" };
const time = (page: Page, side: "start" | "end") => page.locator(`[data-side=${side}]`);
const sent = (page: Page) => page.locator("output");

test("typed from the label to Enter, 9 to 5 is a day at work", engines, async ({ page }) => {
  await open(page, "Twelve");
  await page.getByText("Hours", { exact: true }).click();
  // 9 and 5 go on to the minutes, and these to AM or PM.
  await page.keyboard.type("900");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.type("500");
  await page.keyboard.press("Enter");
  await expect(sent(page)).toHaveText("09:00 17:00");
});

test("fills in the half where it stands in front of the hour", engines, async ({ page }) => {
  await open(page, "Korean");
  await time(page, "start").locator("[data-type=hour] input").focus();
  await page.keyboard.type("900");
  // The last digit has moved the focus on to the end by itself.
  await expect(time(page, "end").locator("input").first()).toBeFocused();
  await time(page, "end").locator("[data-type=hour] input").focus();
  await page.keyboard.type("530");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(sent(page)).toHaveText("09:00 17:30");
});

test("puts the length below the times where it has no room", engines, async ({ page }) => {
  await open(page, "Night");
  const length = page.locator("[data-slot=time-range-field-length]");
  const y = async (at: typeof length) => (await at.boundingBox())?.y ?? Number.NaN;
  expect(Math.abs((await y(length)) - (await y(time(page, "end"))))).toBeLessThan(10);
  await page.locator("#room").evaluate((el) => {
    el.style.width = "210px";
  });
  await expect
    .poll(async () => (await y(length)) - (await y(time(page, "end"))))
    .toBeGreaterThan(15);
  // Both times still share a line, and nothing sticks out.
  expect(await y(time(page, "start"))).toBeCloseTo(await y(time(page, "end")), 0);
  const frame = page.locator("[data-slot=time-range-field]");
  expect(await frame.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
});

test(
  "opens the list at its time, and the end comes along with a new start",
  engines,
  async ({ page }) => {
    await open(page, "Lists");
    await page.getByRole("button", { name: "Choose the start" }).click();
    const list = page.getByRole("listbox");
    await expect(list).toBeVisible();
    await expect(page.getByRole("option", { name: "09:00" })).toBeFocused();
    const [frame, popup] = [await time(page, "start").boundingBox(), await list.boundingBox()];
    expect(Math.abs((popup?.x ?? 0) - (frame?.x ?? 0))).toBeLessThan(16);
    expect(popup?.y).toBeGreaterThan((frame?.y ?? 0) + (frame?.height ?? 0) - 1);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(list).toBeHidden();
    await expect(page.getByRole("button", { name: "Choose the start" })).toBeFocused();
    await page.getByRole("button", { name: "Save" }).click();
    await expect(sent(page)).toHaveText("09:15 10:15");
  },
);
