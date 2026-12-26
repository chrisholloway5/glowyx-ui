import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/drill-bar-chart.fixture");
const slider = (page: Page) => page.getByRole("slider", { name: "Sales" });
/** Lets the request come back that the chart is waiting for. */
const answer = async (page: Page) => {
  await expect(page.getByRole("figure", { name: "Sales" })).toHaveAttribute("aria-busy", "true");
  await page.evaluate(() => window.dispatchEvent(new Event("answer")));
};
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
    await answer(page);
    await expect(slider(page)).toBeFocused();
    await expect(slider(page)).toHaveAttribute("aria-valuetext", /^A place with a long name/);
    expect(await height(page)).toBe(before);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.keyboard.press("Backspace");
    await expect(slider(page)).toBeFocused();
    await expect(slider(page)).toHaveAttribute("aria-valuetext", /^Europe/);
  });
}

test("one Backspace too many stays on the page", { tag: "@engines" }, async ({ page }) => {
  await page.route("http://localhost/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
  );
  // A page to go back to: there are browsers that do so with this key.
  await page.goto("http://localhost/before");
  await page.goto("http://localhost/chart");
  await open(page);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await answer(page);
  await expect(slider(page)).toHaveAttribute("aria-valuetext", /^A place with a long name/);
  await page.keyboard.press("Backspace");
  await expect(slider(page)).toHaveAttribute("aria-valuetext", /^Europe/);
  const backspace = async () => {
    const left = page.waitForEvent("framenavigated", { timeout: 1000 }).then(
      () => true,
      () => false,
    );
    await page.keyboard.press("Backspace");
    expect(await left).toBe(false);
  };
  await backspace();
  await expect(slider(page)).toBeFocused();
  // From the path too, where a press on one of its steps leaves the focus.
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "World" }).focus();
  const here = page.locator('[data-slot="drill-bar-chart-here"]');
  for (const _ of ["up", "stay"]) {
    await backspace();
    await expect(here).toHaveText("World");
    await expect(here).toBeFocused();
  }
  expect(page.url()).toBe("http://localhost/chart");
});

test("the bars stay under the pointer, however long a name is", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  const bar = page.locator('[data-slot="drill-bar-chart-opener"]').last();
  const before = await bar.boundingBox();
  await bar.hover();
  await expect(page.getByRole("button", { name: /^Open The islands/ })).toBeVisible();
  expect(await bar.boundingBox()).toEqual(before);
});

test("a click on a name opens its bar, and one that failed can be asked for again", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await open(page);
  const name = page.locator('[data-slot="drill-bar-chart-index-text"]', { hasText: "Asia" });
  const box = await name.boundingBox();
  await page.mouse.click((box?.x ?? 0) + 5, (box?.y ?? 0) + 5);
  await answer(page);
  await page.getByRole("button", { name: "Try again" }).click();
  await answer(page);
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
