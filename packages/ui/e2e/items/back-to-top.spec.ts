import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/back-to-top.fixture", "body{margin:0}");
test.use({ viewport: { width: 800, height: 600 } });

const button = (page: Page) => page.locator("[data-slot=back-to-top]");
const scrollTo = (page: Page, top: number) => page.evaluate((top) => window.scrollTo(0, top), top);
const place = (page: Page) => page.evaluate(() => Math.round(scrollY));
const frames = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );

/** Down, and a little back. */
async function turnRound(page: Page, top = 6000) {
  await scrollTo(page, top + 200);
  await frames(page);
  await scrollTo(page, top);
  await expect(button(page)).toBeVisible();
}

test("it brings people to the start, and Tab goes on from there", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await expect(button(page)).toBeHidden();
  await turnRound(page);
  await button(page).click();
  await expect.poll(() => place(page)).toBe(0);
  await expect(button(page)).toBeHidden();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "First link" })).toBeFocused();
  expect(await place(page)).toBe(0);
});

test("Tab passes it by while it isn't shown", async ({ page }) => {
  await open(page);
  await page.getByRole("link", { name: "Last link" }).focus();
  await expect(button(page)).toBeHidden();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Foot" })).toBeFocused();
});

test("it stays above the footer and makes the page no longer", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect(await page.evaluate(() => document.querySelector("main")?.scrollHeight)).toBe(
    await page.evaluate(() => document.querySelector("main")?.clientHeight),
  );
  await turnRound(page);
  // It rises by 8px as it fades in.
  await expect
    .poll(async () => {
      const box = await button(page).boundingBox();
      return box ? Math.round(box.y + box.height) : 0;
    })
    .toBe(584);
  await scrollTo(page, 99_999);
  await frames(page);
  await page.evaluate(() => window.scrollBy(0, -40));
  await expect(button(page)).toBeVisible();
  await expect
    .poll(async () => {
      const [up, foot] = [
        await button(page).boundingBox(),
        await page.getByTestId("footer").boundingBox(),
      ];
      return Math.round((foot?.y ?? 0) - (up ? up.y + up.height : 0));
    })
    .toBe(16);
});

test("a wheel stops the ride", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  await turnRound(page, 1100);
  await page.mouse.move(400, 300);
  await button(page).evaluate((el) => (el as HTMLElement).click());
  await page.waitForFunction(() => scrollY < 1100);
  await page.evaluate(() =>
    addEventListener(
      "wheel",
      () => {
        document.title = String(Math.round(scrollY));
      },
      { capture: true, once: true },
    ),
  );
  await page.mouse.wheel(0, 40);
  await expect(page).toHaveTitle(/^\d+$/);
  const ended = Number(await page.title());
  await page.waitForTimeout(1200);
  expect(await place(page)).toBeGreaterThan(0);
  // The wheel itself may still move it by its 40 px. Firefox used to ride on to the start.
  expect(Math.abs((await place(page)) - ended)).toBeLessThan(60);
});
