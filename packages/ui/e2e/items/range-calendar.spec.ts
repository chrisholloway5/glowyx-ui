import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/range-calendar.fixture");

const stay = (page: Page) => page.getByRole("group", { name: "Stay" });
const summary = (page: Page) => stay(page).locator("[data-slot=range-calendar-summary]");

test("the first day outlasts the month buttons, the menus and a press between the days", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const calendar = stay(page);
  await calendar.getByRole("button", { name: /24 December/ }).click();
  await expect(summary(page)).toHaveText(/^24 Dec 2026 –/);
  // Safari gives a pressed button no focus: this must not look like leaving.
  await calendar.getByRole("button", { name: "Next month" }).click();
  await summary(page).click();
  await calendar.getByRole("combobox", { name: "Choose a month" }).click();
  await page.getByRole("option", { name: "March" }).click();
  await expect(calendar.getByRole("grid", { name: "March 2027" })).toBeVisible();
  await calendar.getByRole("button", { name: "Wednesday, 3 March 2027" }).click();
  await expect(summary(page)).toHaveText(/^24 Dec 2026 – 3 Mar 2027 70 days$/);
});

test("going on to something else gives the first day up", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await stay(page)
    .getByRole("button", { name: /24 December/ })
    .click();
  await page.keyboard.press("ArrowRight");
  await expect(summary(page)).toHaveText(/2 days$/);
  await page.getByRole("button", { name: "Elsewhere" }).click();
  await expect(summary(page)).toHaveText("");
});

test("it has as many months as fit beside each other", async ({ page }) => {
  await open(page);
  const grids = stay(page).getByRole("grid");
  await expect(grids).toHaveCount(2);
  const width = (value: string) =>
    page.getByTestId("box").evaluate((box, value) => {
      box.style.width = value;
    }, value);
  await width("400px");
  await expect(grids).toHaveCount(1);
  await width("600px");
  await expect(grids).toHaveCount(2);
});

test("the first Escape gives up the first day, the second closes the popover", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Dates" }).click();
  const calendar = page.getByRole("group", { name: "In a popover" });
  await expect(calendar.getByRole("grid")).toHaveCount(2);
  await calendar.getByRole("button", { name: /24 December/ }).click();
  await expect(calendar.getByRole("gridcell", { selected: true })).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(calendar.getByRole("gridcell", { selected: true })).toHaveCount(0);
  await expect(calendar).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(calendar).toBeHidden();
});

test("out of use, a day and the band behind it are faint as one", async ({ page }) => {
  await open(page);
  const cell = page.getByRole("group", { name: "Out of use" }).locator("[data-range-start]");
  await expect(cell).toHaveCSS("opacity", "0.5");
  await expect(cell.getByRole("button")).toHaveCSS("opacity", "1");
});

test.describe("by touch", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 700 } });
  test("there is one month and no preview", async ({ page }) => {
    await open(page);
    const calendar = stay(page);
    await expect(calendar.getByRole("grid")).toHaveCount(1);
    await calendar.getByRole("button", { name: /24 December/ }).tap();
    await expect(calendar.locator("[data-preview]")).toHaveCount(0);
    await calendar.getByRole("button", { name: /28 December/ }).tap();
    await expect(summary(page)).toHaveText(/5 days$/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});
