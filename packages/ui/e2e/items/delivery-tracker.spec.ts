import { expect, type Page, test } from "@playwright/test";
import { brokenWords, itemPage } from "./page.js";

const { open } = itemPage("delivery-tracker");
const engines = { tag: "@engines" };

const steps = (page: Page) => page.locator("[data-slot=delivery-tracker-steps]");
const room = (page: Page, width: number) =>
  page.locator("#room").evaluate((el, width) => {
    el.style.width = `${width}px`;
  }, width);

test("lies across where there is room, and stands where there isn't", engines, async ({ page }) => {
  await open(page, "Steps");
  await expect(steps(page)).toHaveAttribute("data-orientation", "horizontal");
  await room(page, 240);
  await expect(steps(page)).toHaveAttribute("data-orientation", "vertical");
  await room(page, 700);
  await expect(steps(page)).toHaveAttribute("data-orientation", "horizontal");
});

test("stands when a long word doesn't fit into its column", engines, async ({ page }) => {
  await open(page, "LongLabels");
  await expect(steps(page)).toHaveAttribute("data-orientation", "vertical");
  expect(await steps(page).evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test("comes from the server standing, with every word in it", async ({ page }) => {
  await open(page, "Steps", { hydrate: "never" });
  await expect(steps(page)).toHaveAttribute("data-orientation", "vertical");
  await expect(steps(page).getByRole("listitem")).toHaveCount(4);
});

test("shows only the step that is reached under a narrow bar", async ({ page }) => {
  await open(page, "Bar");
  const words = (label: string) =>
    page.locator("[data-slot=delivery-tracker-label]", { hasText: label });
  for (const label of ["Ordered", "On its way", "Delivered"]) {
    await expect(words(label)).toBeInViewport();
  }
  await room(page, 180);
  // The words of the others are in a box of one pixel.
  const shown = () =>
    page
      .locator("[data-slot=delivery-tracker-text]")
      .evaluateAll((all) =>
        all.filter((el) => el.getBoundingClientRect().width > 2).map((el) => el.textContent),
      );
  await expect.poll(shown).toEqual([expect.stringContaining("On its way")]);
  // The others are still read out.
  await expect(page.getByRole("listitem")).toHaveCount(4);
  await expect(page.getByRole("listitem").first()).toContainText("Ordered");
});

test("moves nothing for people who asked for less motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "Steps");
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("what happened stands below its time before large text cuts a word in two", async ({
  page,
}) => {
  await open(page, "Events");
  const first = page.locator("[data-slot=delivery-tracker-event]").first();
  const isBelow = () =>
    first.evaluate((row) => {
      const [when, what] = [...row.children].map((part) => part.getBoundingClientRect());
      return (what?.top ?? 0) >= (when?.bottom ?? 0);
    });
  expect(await isBelow()).toBe(false);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  expect(await isBelow()).toBe(true);
  expect(await brokenWords(page.locator("[data-slot=delivery-tracker-what]"))).toEqual([]);
});
