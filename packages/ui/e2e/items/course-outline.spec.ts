import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("course-outline");

test("the whole row opens a lesson, but its box only ticks it", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Marks");
  const row = page.locator("[data-slot=course-outline-lesson]", { hasText: "Centring" });
  const box = page.getByRole("checkbox", { name: "Mark “Centring” as done" });
  await box.click();
  await expect(box).toBeChecked();
  expect(new URL(page.url()).hash).toBe("");
  await expect(page.getByRole("button", { name: /^Clay/ })).toContainText("All done");
  const size = await row.boundingBox();
  if (!size) throw new Error("The row isn't there");
  await page.mouse.click(size.x + size.width - 6, size.y + size.height / 2);
  await expect.poll(() => new URL(page.url()).hash).toBe("#centre");
});

test("the keys go through chapters, boxes and lessons", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Marks");
  const clay = page.getByRole("button", { name: /^Clay/ });
  await clay.focus();
  await page.keyboard.press("Enter");
  await expect(clay).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("link", { name: "Wedging" })).toBeHidden();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("link", { name: "Wedging" })).toBeVisible();
  const box = page.getByRole("checkbox", { name: "Mark “Wedging” as done" });
  await box.focus();
  await page.keyboard.press("Space");
  await expect(box).not.toBeChecked();
  await expect(clay).toContainText("2 lessons");
});

test("a search opens what fits, and leaves the chapters as they were", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Marks");
  await page.getByRole("button", { name: /^Donau/ }).click();
  const field = page.getByRole("searchbox", { name: "Search lessons" });
  await field.fill("kiln");
  await expect(page.getByText("The kiln")).toBeVisible();
  await expect(page.getByText("Wedging")).toHaveCount(0);
  await field.press("Escape");
  await expect(page.getByRole("link", { name: "Wedging" })).toBeVisible();
  await expect(page.getByText("The kiln")).toBeHidden();
});

test("nothing is wider than a narrow place", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Narrow");
  const outline = page.locator("[data-slot=course-outline]");
  expect(await outline.evaluate((nav) => nav.scrollWidth - nav.clientWidth)).toBe(0);
  const edge = await outline.evaluate((nav) => nav.getBoundingClientRect().right);
  const ends = await page
    .locator("[data-slot=course-outline-end], [data-slot=course-outline-title]")
    .evaluateAll((all) => all.map((end) => end.getBoundingClientRect().right));
  for (const end of ends) expect(end).toBeLessThanOrEqual(edge + 1);
});
