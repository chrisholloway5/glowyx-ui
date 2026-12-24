import { expect, type Locator, type Page, test } from "@playwright/test";
import { effectPage } from "./page.js";

const { open } = effectPage("use-edge-inset");

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It has no box");
  return { ...found, bottom: found.y + found.height };
}
const region = (page: Page, name: string) => page.getByRole("region", { name });

test("bars at one edge stand on each other, also when one of them wraps", async ({ page }) => {
  await open(page, "LongPage");
  const gap = async () =>
    (await box(region(page, "Cookies"))).y - (await box(region(page, "Save"))).bottom;
  const before = (await box(region(page, "Cookies"))).height;
  expect(Math.abs(await gap())).toBeLessThan(0.1);
  await page.setViewportSize({ width: 320, height: 720 });
  expect((await box(region(page, "Cookies"))).height).toBeGreaterThan(before);
  await expect.poll(async () => Math.abs(await gap())).toBeLessThan(0.1);
});

test("a control that is reached with Tab isn't behind a bar @engines", async ({ page }) => {
  await open(page, "LongPage");
  /** The name of what has focus, once it is between the bars. */
  const clear = () =>
    page.evaluate(() => {
      const at = (el: Element | null) => el?.getBoundingClientRect() ?? new DOMRect();
      const focused = at(document.activeElement);
      const free =
        focused.top >= at(document.querySelector("[aria-label=Head]")).bottom &&
        focused.bottom <= at(document.querySelector("[aria-label=Save]")).top;
      return free ? document.activeElement?.getAttribute("aria-label") : "behind a bar";
    });
  // Far enough to scroll down, and back up again.
  for (let i = 1; i <= 13; i += 1) {
    await page.keyboard.press("Tab");
    await expect.poll(clear).toBe(`Field ${i}`);
  }
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
  for (let i = 12; i >= 1; i -= 1) {
    await page.keyboard.press("Shift+Tab");
    await expect.poll(clear).toBe(`Field ${i}`);
  }
});

test("a toast stays above the bar, and comes down when it goes", async ({ page }) => {
  await open(page, "WithToast");
  await page.getByRole("button", { name: "Toast" }).click();
  const note = page.locator("[data-slot=toast]");
  await expect(note).toBeVisible();
  await expect
    .poll(async () => (await box(region(page, "Save"))).y - (await box(note)).bottom)
    .toBeGreaterThan(8);
  await page.getByRole("button", { name: "Bar" }).click();
  await expect.poll(async () => (await box(note)).bottom).toBeGreaterThan(670);
  expect(await page.evaluate(() => document.documentElement.getAttribute("style") ?? "")).toBe("");
});
