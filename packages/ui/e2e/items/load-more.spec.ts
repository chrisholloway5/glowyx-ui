import { expect, type Page, test } from "@playwright/test";
import { itemPage, seenFromLeft } from "./page.js";

const { open } = itemPage("load-more");

const requests = (page: Page) =>
  page.evaluate(() => Number(document.documentElement.dataset.requests ?? 0));
const entry = (page: Page, n: number) => page.getByText(`Entry ${n}`, { exact: true });
const answer = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event("answer")));
const topOf = async (page: Page, n: number) => (await entry(page, n).boundingBox())?.y ?? -999;

test("fills a tall window, then waits, and two fast scrolls send one request", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 880 });
  await open(page, "Auto");
  // 880px and the 100px ahead hold no more than 20 entries of 50px.
  await expect(entry(page, 20)).toBeAttached();
  await page.waitForTimeout(400);
  expect(await requests(page)).toBe(3);

  await page.evaluate(() => {
    window.scrollTo(0, 9999);
    window.scrollTo(0, 0);
    window.scrollTo(0, 9999);
  });
  await expect(entry(page, 25)).toBeAttached();
  await page.waitForTimeout(400);
  expect(await requests(page)).toBe(4);
});

test("asks for no more than a window holds where the browser is late to say what is in it", {
  tag: "@engines",
}, async ({ page }) => {
  await page.addInitScript(() => {
    const Real = window.IntersectionObserver;
    window.IntersectionObserver = class extends Real {
      constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        super((entries, observer) => setTimeout(() => callback(entries, observer), 200), options);
      }
    };
  });
  await page.setViewportSize({ width: 600, height: 880 });
  await open(page, "Auto");
  await expect(entry(page, 20)).toBeAttached();
  await page.waitForTimeout(800);
  expect(await requests(page)).toBe(3);
});

test("the old entries stay where they are, and a key leads to the first new one", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 500 });
  await open(page, "Press");
  const button = page.getByRole("button", { name: "Load more" });
  await button.scrollIntoViewIfNeeded();
  const width = (await button.boundingBox())?.width;
  const before = await topOf(page, 20);
  await button.click();
  await expect(page.getByRole("button", { name: "Loading" })).toBeVisible();
  expect((await page.getByRole("button").boundingBox())?.width).toBe(width);
  await answer(page);
  await expect(entry(page, 30)).toBeAttached();
  expect(await topOf(page, 20)).toBe(before);

  await expect(button).toBeVisible();
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Loading" })).toBeFocused();
  await answer(page);
  await expect(entry(page, 31)).toBeFocused();
  await expect(entry(page, 31)).toBeInViewport();
});

test("older entries above leave the view in place, also while one scrolls on", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Older");
  const box = page.getByTestId("box");
  await box.evaluate((el) => el.scrollTo({ top: 0, behavior: "instant" }));
  // At the very top, where no browser holds the place by itself.
  const before = await topOf(page, 41);
  await page.getByRole("button", { name: "Earlier messages" }).click();
  await expect(entry(page, 21)).toBeAttached();
  expect(Math.abs((await topOf(page, 41)) - before)).toBeLessThanOrEqual(1);
  await page.waitForTimeout(700);
  expect(await box.evaluate((el) => el.style.overflowAnchor)).toBe("");

  // The last page: the button goes with it, and the reader scrolls in the meantime.
  await box.evaluate((el) => el.scrollTo({ top: 0, behavior: "instant" }));
  await page.getByRole("button", { name: "Earlier messages" }).click();
  await box.evaluate((el) => el.scrollTo({ top: 120, behavior: "instant" }));
  const now = await topOf(page, 24);
  await expect(entry(page, 1)).toBeAttached();
  await expect(page.getByText("That's everything")).toBeAttached();
  await page.waitForTimeout(100);
  await expect(entry(page, 20)).toBeFocused();
  expect(Math.abs((await topOf(page, 24)) - now)).toBeLessThanOrEqual(1);
  expect(await requests(page)).toBe(2);
});

test("a long word breaks inside its button, and the count is the same from right to left", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Narrow", { dir: "rtl" });
  const { room, needed } = await page
    .getByRole("button")
    .evaluate((el) => ({ room: el.clientWidth, needed: el.scrollWidth }));
  expect(needed).toBeLessThanOrEqual(room);
  expect(await seenFromLeft(page.locator("[data-slot=load-more-count]"))).toBe("3 of 12");
});
