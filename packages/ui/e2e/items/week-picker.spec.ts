import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/week-picker.fixture");

test("any day of a row chooses its week, also one of the next month", async ({ page }) => {
  await open(page);
  const calendar = page.getByRole("group", { name: "Alone" });
  const week = calendar.getByRole("row", { name: /^Week 53/ });
  const day = await week.getByText("2", { exact: true }).boundingBox();
  if (!day) throw new Error("2 January isn't drawn");
  await page.mouse.click(day.x + day.width / 2, day.y + day.height / 2);
  await expect(week).toHaveAttribute("aria-selected", "true");
  await expect(calendar.getByRole("grid", { name: "December 2026" })).toBeVisible();
  // The keys go on from there, in browsers that give a pressed button no focus too.
  await page.keyboard.press("ArrowUp");
  await expect(calendar.getByRole("button", { name: /^Week 52/ })).toBeFocused();
});

test("four, five and six weeks are as high", async ({ page }) => {
  await open(page);
  const calendar = page.getByRole("group", { name: "Alone" });
  const height = async () => (await calendar.boundingBox())?.height;
  const before = await height();
  const weeks = new Set<number>();
  for (let month = 0; month < 6; month++) {
    weeks.add(await calendar.getByRole("button", { name: /^Week/ }).count());
    expect(await height()).toBe(before);
    await calendar.getByRole("button", { name: "Next month" }).click();
  }
  expect([...weeks].sort()).toEqual([4, 5, 6]);
});

test("the popup opens on the chosen week and gives the focus back", async ({ page }) => {
  await open(page);
  const button = page.getByRole("button", { name: /^Behind a button/ });
  await button.focus();
  await page.keyboard.press("Enter");
  const popup = page.getByRole("dialog");
  await expect(popup.getByRole("button", { name: /^Week 52/ })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(popup).toHaveCount(0);
  await expect(button).toBeFocused();
  await expect(button).toContainText("Week 53, 28 December 2026 – 3 January 2027");
});
