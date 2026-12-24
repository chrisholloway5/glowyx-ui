import { expect, type Page, test } from "@playwright/test";
import { itemPage, testEffectPage } from "./page.js";

const { open } = itemPage("image-trail");
testEffectPage("image-trail", open, { scene: "Section" });

/** The middles of the pictures that can be seen, from left to right. */
const seen = (page: Page) =>
  page.locator("[data-image-trail-print=moving]").evaluateAll((all) =>
    all
      .filter((el) => Number(getComputedStyle(el).opacity) > 0)
      .map((el) => {
        const { left, top, width, height } = el.getBoundingClientRect();
        return { x: Math.round(left + width / 2), y: Math.round(top + height / 2) };
      })
      .sort((a, b) => a.x - b.x),
  );
const still = (page: Page) =>
  page
    .locator("[data-image-trail-print=still]")
    .first()
    .evaluate((el) => getComputedStyle(el).opacity);

test("leaves pictures behind it at equal distances, and they fade", async ({ page }) => {
  await open(page, "Section");
  await page.mouse.move(100, 340);
  await page.waitForTimeout(50);
  await page.mouse.move(400, 340);
  await expect.poll(async () => (await seen(page)).length).toBe(3);
  expect(await seen(page)).toEqual([
    { x: 190, y: 340 },
    { x: 280, y: 340 },
    { x: 370, y: 340 },
  ]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1280);
  await expect.poll(async () => (await seen(page)).length).toBe(0);
});

test("the still ones go while the pointer is in it, and come back", async ({ page }) => {
  await open(page, "Section");
  expect(await still(page)).toBe("1");
  await page.mouse.move(100, 340);
  await expect.poll(() => still(page)).toBe("0");
  await page.mouse.move(100, 600);
  await expect.poll(() => still(page)).toBe("1");
});

test("brings up nothing over a link, which can be pressed", async ({ page }) => {
  await open(page, "Section");
  await page.mouse.move(530, 200);
  await page.waitForTimeout(50);
  await page.mouse.move(780, 200, { steps: 5 });
  await page.waitForTimeout(80);
  expect(await seen(page)).toEqual([]);
  await page.mouse.down();
  await page.mouse.up();
  await expect(page).toHaveURL(/#all$/);
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true });
  test("a tap leaves no trail and the still ones stay", async ({ page }) => {
    await open(page, "Section");
    await page.touchscreen.tap(100, 340);
    await page.touchscreen.tap(500, 340);
    await page.waitForTimeout(100);
    expect(await seen(page)).toEqual([]);
    expect(await still(page)).toBe("1");
  });
});
