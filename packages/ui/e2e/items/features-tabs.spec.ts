import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "features-tabs", show: "block" };

const wide = { width: 1280, height: 900 };
const phone = { width: 390, height: 844 };
const height = (page: Page) =>
  page
    .locator("[data-slot=section]")
    .evaluate((section) => Math.round(section.getBoundingClientRect().height));

test("keeps the feature that people read about when the phone is turned", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize(wide);
  await openPiece(page, show);
  await page.getByRole("tab", { name: "Calendar" }).click();
  await page.setViewportSize(phone);
  const part = (name: string) => page.getByRole("button", { name, exact: true });
  await expect(part("Calendar")).toHaveAttribute("aria-expanded", "true");
  await part("The day").click();
  await page.setViewportSize(wide);
  await expect(page.getByRole("tab", { name: "The day" })).toHaveAttribute("aria-selected", "true");

  // All parts closed on a phone still leave a tab with its panel.
  await page.setViewportSize(phone);
  await part("The day").click();
  await expect(part("The day")).toHaveAttribute("aria-expanded", "false");
  await page.setViewportSize(wide);
  await expect(page.getByRole("tab", { selected: true })).toHaveText("The day");
  await expect(page.getByRole("tabpanel", { name: "The day" })).toBeVisible();
});

test("only one of its two forms can be reached", async ({ page }) => {
  await page.setViewportSize(wide);
  await openPiece(page, show);
  await expect(page.getByRole("tab")).toHaveCount(4);
  await expect(page.getByRole("button", { name: "Board", exact: true })).toHaveCount(0);
  await page.setViewportSize(phone);
  await expect(page.getByRole("tab")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Board", exact: true })).toHaveCount(1);
});

for (const width of [1280, 800])
  test(`is as high with each feature, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openPiece(page, show);
    const heights: number[] = [];
    for (const name of ["Board", "Calendar", "The day", "Places"]) {
      await page.getByRole("tab", { name }).click();
      await expect(page.getByRole("tabpanel", { name })).toBeVisible();
      heights.push(await height(page));
    }
    expect(new Set(heights).size).toBe(1);
  });

test("the button to stop comes with the script and moves no tab", async ({ page }) => {
  await page.setViewportSize(wide);
  const left = () =>
    page
      .getByRole("tab")
      .first()
      .evaluate((tab) => tab.getBoundingClientRect().left);
  await openPiece(page, show);
  const before = await left();
  await openPiece(page, show, { props: { autoAdvance: true } });
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  expect(await left()).toBe(before);
});
