import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("use-stick-to-bottom");

const press = (page: Page, name: string) => page.getByRole("button", { name }).click();
/** How far the end is below what is in view. */
const left = (log: Locator) =>
  log.evaluate((el) => Math.round(el.scrollHeight - el.clientHeight - el.scrollTop));
const top = (log: Locator) => log.evaluate((el) => Math.round(el.scrollTop));

test("keeps the end while it grows and while the area gets smaller @engines", async ({ page }) => {
  const log = await open(page, "Log");
  await expect.poll(() => left(log)).toBe(0);
  await press(page, "Grow");
  await expect(log.getByText("Line 45")).toBeAttached();
  await expect.poll(() => left(log)).toBe(0);
  await press(page, "Resize");
  await expect.poll(() => log.evaluate((el) => el.clientHeight)).toBe(120);
  await expect.poll(() => left(log)).toBe(0);
  await expect(page.getByRole("status")).toHaveText("at the end, following");
});

test("a wheel upwards lets go, and the way back takes hold again @engines", async ({ page }) => {
  const log = await open(page, "Log");
  await expect.poll(() => left(log)).toBe(0);
  await log.hover();
  await page.mouse.wheel(0, -200);
  await expect(page.getByRole("status")).toHaveText("away, free");
  await expect.poll(() => left(log)).toBe(200);
  const before = await top(log);
  await press(page, "Grow");
  await expect(log.getByText("Line 45")).toBeAttached();
  expect(await top(log)).toBe(before);

  await log.hover();
  await page.mouse.wheel(0, 1000);
  await expect(page.getByRole("status")).toHaveText("at the end, following");
  await press(page, "Grow");
  await expect.poll(() => left(log)).toBe(0);
});

test("the keyboard lets go, and scrollToEnd follows again", async ({ page }) => {
  const log = await open(page, "Log");
  await expect.poll(() => left(log)).toBe(0);
  await log.focus();
  await page.keyboard.press("PageUp");
  await expect(page.getByRole("status")).toHaveText("away, free");
  await press(page, "End");
  await expect(page.getByRole("status")).toHaveText("at the end, following");
  await expect.poll(() => left(log)).toBe(0);
  // Growth in the middle of the way there.
  await log.focus();
  await page.keyboard.press("Home");
  await expect.poll(() => top(log)).toBe(0);
  await press(page, "End");
  await press(page, "Grow");
  await expect.poll(() => left(log)).toBe(0);
});

test("holds still while text is selected", async ({ page }) => {
  const log = await open(page, "Log");
  await expect.poll(() => left(log)).toBe(0);
  // On the word: beside it, Safari marks nothing.
  await log.getByText("Line 39").dblclick({ position: { x: 8, y: 8 } });
  expect(await page.evaluate(() => String(getSelection()).trim())).not.toBe("");
  const before = await top(log);
  // Not with the mouse, which would take the selection away.
  await page.getByRole("button", { name: "Grow" }).evaluate((el: HTMLElement) => el.click());
  await expect(log.getByText("Line 45")).toBeAttached();
  await page.waitForTimeout(100);
  expect(await top(log)).toBe(before);
});
