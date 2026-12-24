import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/drill-bar-chart.fixture");
const slider = (page: Page) => page.getByRole("slider", { name: "Sales" });
const height = async (page: Page) =>
  (await page.locator('[data-slot="drill-bar-chart-root"]').boundingBox())?.height;

for (const width of [320, 1280]) {
  test(`the keyboard keeps its place on the way in and out, ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await open(page);
    const before = await height(page);
    await page.keyboard.press("Tab");
    await expect(slider(page)).toBeFocused();
    await page.keyboard.press("Enter");
    // It waits in the empty box, and goes on to the first bar.
    await expect(page.locator('[data-slot="drill-bar-chart-empty"]')).toBeFocused();
    await expect(slider(page)).toBeFocused();
    await expect(slider(page)).toHaveAttribute("aria-valuetext", /^A place with a long name/);
    expect(await height(page)).toBe(before);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.keyboard.press("Backspace");
    await expect(slider(page)).toBeFocused();
    await expect(slider(page)).toHaveAttribute("aria-valuetext", /^Europe/);
  });
}

test("a click on a name opens its bar, and one that failed can be asked for again", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await open(page);
  const name = page.locator('[data-slot="drill-bar-chart-index-text"]', { hasText: "Asia" });
  const box = await name.boundingBox();
  await page.mouse.click((box?.x ?? 0) + 5, (box?.y ?? 0) + 5);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(slider(page)).toBeFocused();
  await page.getByRole("button", { name: "World" }).click();
  await expect(page.locator('[data-slot="drill-bar-chart-here"]')).toBeFocused();
  await expect(slider(page)).toHaveAttribute("aria-valuetext", /^Asia/);
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });
  test("the first tap shows a bar, and the second opens it", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await open(page);
    const bar = page.locator('[data-slot="drill-bar-chart-opener"]').first();
    await bar.tap();
    await expect(page.locator('[data-slot="chart-tooltip"]')).toBeVisible();
    await expect(page.locator('[data-slot="drill-bar-chart-here"]')).toHaveText("World");
    await bar.tap();
    await expect(page.locator('[data-slot="drill-bar-chart-here"]')).toHaveText("Europe");
  });
});
