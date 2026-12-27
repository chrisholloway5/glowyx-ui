import { expect, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("interval-timer");

const root = (page: Page) => page.locator("[data-slot=interval-timer]");
const label = (page: Page) => page.locator("[data-slot=interval-timer-label]");
const clock = (page: Page) => page.locator("[data-slot=interval-timer-clock]");
const button = (page: Page, name: string) => page.getByRole("button", { name });

test("runs through its phases to the end by the real clock", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page, "Short");
  await button(page, "Start").click();
  await expect(root(page)).toHaveAttribute("data-status", "done", { timeout: 15_000 });
  await expect(page.locator("output")).toHaveText("b end");
  await expect(label(page)).toHaveText("Done");
});

test("the keys alone start, skip and reset it, and the focus stays", { tag: "@engines" }, async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-24T12:00:00Z") });
  await open(page, "Basic");
  await button(page, "Next phase").focus();
  await page.keyboard.press("Enter");
  await expect(label(page)).toHaveText("Work");
  await page.keyboard.press("Enter");
  await expect(label(page)).toHaveText("Rest");
  await button(page, "Continue").focus();
  await page.keyboard.press("Space");
  await page.clock.runFor(5000);
  await expect(clock(page)).toHaveText("0:15");
  const pause = button(page, "Pause");
  await expect(pause).toBeFocused();
  await button(page, "Reset").focus();
  await page.keyboard.press("Enter");
  await expect(label(page)).toHaveText("Get ready");
  await expect(button(page, "Reset")).toBeFocused();
});

test("the last three seconds are three dots, and nothing jumps", { tag: "@engines" }, async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-12-24T12:00:00Z") });
  await open(page, "Basic");
  const box = await root(page).boundingBox();
  await button(page, "Start").click();
  await page.clock.runFor(2000);
  await expect(page.locator("[data-slot=interval-timer-dot]")).toHaveCount(3);
  expect(await root(page).boundingBox()).toEqual(box);
  await page.clock.runFor(1000);
  await expect(page.locator("[data-slot=interval-timer-dot]")).toHaveCount(2);
  await page.clock.runFor(2000);
  await expect(label(page)).toHaveText("Work");
  await expect(page.locator("[data-slot=interval-timer-dot]")).toHaveCount(0);
  expect(await root(page).boundingBox()).toEqual(box);
});

test("nothing is wider than a narrow place", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Narrow");
  expect(await root(page).evaluate((card) => card.scrollWidth - card.clientWidth)).toBe(0);
  const fits = await clock(page).evaluate((time) => time.scrollWidth <= time.clientWidth);
  expect(fits).toBe(true);
});

test("in a low place everything can be reached", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Full");
  const reset = button(page, "Reset");
  await reset.scrollIntoViewIfNeeded();
  await expect(reset).toBeInViewport();
  const top = await root(page).evaluate((card) => {
    const scroller = card.parentElement?.parentElement;
    scroller?.scrollTo(0, 0);
    return card.getBoundingClientRect().top - (scroller?.getBoundingClientRect().top ?? 0);
  });
  expect(top).toBeGreaterThanOrEqual(0);
});
