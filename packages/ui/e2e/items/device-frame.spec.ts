import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/device-frame.fixture");

const boxOf = async (page: Page, id: string) => {
  const box = await page.getByTestId(id).boundingBox();
  if (!box) throw new Error(`${id} has no box`);
  return box;
};
const screenOf = async (page: Page, id: string) => {
  const box = await page.getByTestId(id).locator("[data-slot=device-frame-view]").boundingBox();
  if (!box) throw new Error(`the screen of ${id} has no box`);
  return box;
};

test("the server's page is drawn at the size it keeps", { tag: "@engines" }, async ({ page }) => {
  await open(page);
  expect((await boxOf(page, "medium")).width).toBe(240);
  const before = await boxOf(page, "medium-page");
  const screen = await screenOf(page, "medium");
  expect(before.width).toBeCloseTo(screen.width, 0);
  expect(before.height).toBeCloseTo(screen.height, 0);
  await page.evaluate(() => (window as unknown as { takeOver: () => void }).takeOver());
  await page.waitForTimeout(100);
  expect(await boxOf(page, "medium-page")).toEqual(before);
});

test("in a narrow place the device and its page shrink as a whole", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  expect((await boxOf(page, "narrow")).width).toBe(150);
  const screen = await screenOf(page, "narrow");
  await expect
    .poll(async () => (await boxOf(page, "narrow-page")).width)
    .toBeCloseTo(screen.width, 0);
  expect((await boxOf(page, "narrow-page")).height).toBeCloseTo(screen.height, 0);
});

test("a long page scrolls by keyboard, and its own bar stays at the edge", async ({ page }) => {
  await open(page);
  // Tab passes by what is only a picture, and stops at what scrolls and at what is live.
  await page.keyboard.press("Tab");
  const scroller = page.getByRole("img", { name: "A long page" });
  await expect(scroller).toBeFocused();
  const bar = await boxOf(page, "bar");
  const screen = await screenOf(page, "long");
  expect(bar.y + bar.height).toBeCloseTo(screen.y + screen.height, 0);
  expect(bar.width).toBeCloseTo(screen.width, 0);
  await page.keyboard.press("End");
  await expect.poll(() => scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(2000);
  expect(await boxOf(page, "bar")).toEqual(bar);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Press me" })).toBeFocused();
});
