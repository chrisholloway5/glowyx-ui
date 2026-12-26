import { expect, type Locator, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("due-date");
const everywhere = { tag: "@engines" };
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not drawn");
  return box;
};

test("stays on one line beside a long title", everywhere, async ({ page }) => {
  await page.clock.setFixedTime("2036-06-16T09:00:00Z");
  await open(page, "Rows");
  for (const variant of ["text", "icon", "badge"]) {
    const due = page.getByTestId(variant);
    await expect(due).toHaveText("2 days overdue");
    expect((await boxOf(due)).height).toBeLessThan(28);
    expect((await boxOf(page.getByTestId(`title-${variant}`))).height).toBeGreaterThan(30);
    const { x, width } = await boxOf(due);
    expect(x + width).toBeLessThanOrEqual(321);
  }
  // Where it has less room than its words need, it takes more lines.
  const narrow = await boxOf(page.getByTestId("narrow"));
  expect(narrow.width).toBeLessThanOrEqual(90);
  expect(narrow.height).toBeGreaterThan(30);
});

test("turns when its time has come", everywhere, async ({ page }) => {
  // In London it is an hour later than in Greenwich.
  await page.clock.install({ time: "2036-06-16T22:40:00Z" });
  await open(page, "Midnight");
  const [day, moment] = [page.getByTestId("day"), page.getByTestId("moment")];
  await expect(day).toHaveText("Due today");
  await expect(moment).toHaveText("Due today at 23:45");
  await page.clock.runFor("06:01");
  await expect(moment).toHaveText("Overdue since 23:45");
  await expect(moment).toHaveAttribute("data-state", "overdue");
  await expect(day).toHaveText("Due today");
  await page.clock.runFor("14:00");
  await expect(day).toHaveText("1 day overdue");
  // A quarter of an hour isn't a day.
  await expect(moment).toHaveText("Overdue since 23:45");
  await page.clock.runFor("12:00:00");
  await expect(moment).toHaveText("1 day overdue");
});

test.describe("on the other side of the world", () => {
  test.use({ timezoneId: "Pacific/Auckland" });

  test("has the reader's day after the server's", everywhere, async ({ page }) => {
    await page.clock.setFixedTime("2036-06-16T20:00:00Z");
    await open(page, "Anywhere", { hydrate: "never" });
    await expect(page.getByTestId("day")).toHaveText("Due today");
    await expect(page.getByTestId("moment")).toHaveText("17 Jun 2036, 09:00");
    await open(page, "Anywhere");
    await expect(page.getByTestId("day")).toHaveText("1 day overdue");
    await expect(page.getByTestId("moment")).toHaveText("Due today at 21:00");
  });
});

test("reads as English in a right-to-left page", everywhere, async ({ page }) => {
  await page.clock.setFixedTime("2036-06-16T09:00:00Z");
  await open(page, "Mixed", { dir: "rtl" });
  const root = page.getByTestId("icon");
  const icon = await boxOf(root.locator("[data-slot=due-date-icon]"));
  const text = await boxOf(root.locator("[data-slot=due-date-text]"));
  expect(icon.x + icon.width).toBeLessThanOrEqual(text.x);
});
