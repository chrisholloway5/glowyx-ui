import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/calendar-parts.fixture");

test("the arrow keys go on from the day that was pressed", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const calendar = page.getByRole("group", { name: "One" });
  // Safari gives a pressed button no focus by itself.
  await calendar.getByRole("button", { name: /10 December/ }).click();
  await page.keyboard.press("ArrowDown");
  await expect(calendar.getByRole("button", { name: /17 December/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(calendar.getByRole("gridcell", { selected: true })).toHaveText("17");
});

test("four, five and six weeks are as high", async ({ page }) => {
  await open(page);
  const calendar = page.getByRole("group", { name: "One" });
  const height = async () => (await calendar.boundingBox())?.height;
  const before = await height();
  const weeks = new Set<number>();
  for (let month = 0; month < 6; month++) {
    weeks.add(await calendar.getByRole("rowheader").count());
    expect(await height()).toBe(before);
    await calendar.getByRole("button", { name: "Next month" }).click();
  }
  // December to May: February 2027 has four, March five and May six.
  expect([...weeks].sort()).toEqual([4, 5, 6]);
});

test("two months stand below each other in a narrow place", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await open(page);
  const months = page.getByRole("group", { name: "Two" }).getByRole("grid");
  const [first, second] = [await months.first().boundingBox(), await months.last().boundingBox()];
  expect(second?.x).toBe(first?.x);
  expect(second?.y).toBeGreaterThan((first?.y ?? 0) + (first?.height ?? 0));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
