import { expect, type Locator, type Page, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("speed-dial");
test.use({ viewport: { width: 400, height: 600 } });

const trigger = (page: Page) => page.getByRole("button", { name: "Create" });
const items = (page: Page) => page.getByRole("menuitem");
const circle = (item: Locator) => item.locator("[data-slot=speed-dial-item-icon]");
const boxOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("not on the page");
  return { ...box, middle: box.x + box.width / 2, bottom: box.y + box.height };
};

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("a tap opens it and presses nothing else", async ({ page }) => {
    await open(page, "OverAPage");
    await trigger(page).tap();
    await expect(items(page)).toHaveCount(3);
    await page.waitForTimeout(300);
    await expect(items(page)).toHaveCount(3);
    await expect(page.locator("output")).toHaveText("below 0, chosen 0");
    await items(page).nth(1).tap();
    await expect(items(page)).toHaveCount(0);
    await expect(page.locator("output")).toHaveText("below 0, chosen 1");
  });
});

test("a press beside it, also between two actions, closes it and presses nothing below", async ({
  page,
}) => {
  await open(page, "OverAPage");
  const before = await boxOf(trigger(page));
  await trigger(page).click();
  await expect(items(page)).toHaveCount(3);
  // The page doesn't move under the button as it is locked.
  expect((await boxOf(trigger(page))).x).toBe(before.x);
  await page.mouse.click(60, 300);
  await expect(items(page)).toHaveCount(0);

  await trigger(page).click();
  await expect(items(page)).toHaveCount(3);
  await page.waitForTimeout(300);
  const [first, second] = [await boxOf(items(page).first()), await boxOf(items(page).nth(1))];
  await page.mouse.click(first.x + first.width - 10, (first.bottom + second.y) / 2);
  await expect(items(page)).toHaveCount(0);
  await expect(page.locator("output")).toHaveText("below 0, chosen 0");
});

test("it moves above a bar, and back when that goes", async ({ page }) => {
  await open(page, "AboveABanner");
  const bar = page.getByRole("region", { name: "Notice" });
  const gap = async () => (await boxOf(bar)).y - (await boxOf(trigger(page))).bottom;
  await expect.poll(gap).toBeCloseTo(24, 0);
  expect((await boxOf(page.getByRole("button", { name: "At the top" }))).y).toBe(24);
  await page.getByRole("button", { name: "Dismiss" }).click();
  await expect.poll(async () => 600 - (await boxOf(trigger(page))).bottom).toBeCloseTo(24, 0);
});

test("the actions stand above the middle of the button, right to left too", async ({ page }) => {
  await open(page, "RightToLeft", { dir: "rtl" });
  const button = await boxOf(trigger(page));
  expect(button.x).toBe(24);
  await trigger(page).focus();
  await page.keyboard.press("Enter");
  await expect(items(page).first()).toBeFocused();
  await page.waitForTimeout(350);
  for (const item of await items(page).all()) {
    const at = await boxOf(circle(item));
    expect(Math.abs(at.middle - button.middle)).toBeLessThan(1);
    expect(at.width).toBe(44);
    const label = await boxOf(item.locator("[data-slot=speed-dial-item-label]"));
    expect(label.x).toBeGreaterThan(at.x + at.width);
  }
  expect((await boxOf(items(page).last())).bottom).toBeLessThan(button.y);
});

test("hidden while scrolling down, the focus brings it back, and one Escape closes it", async ({
  page,
}) => {
  await open(page, "Hides");
  await page.mouse.wheel(0, 800);
  await expect(trigger(page)).toHaveCSS("opacity", "0");
  await expect(trigger(page)).toHaveCSS("pointer-events", "none");
  await page.evaluate(() => document.querySelector("button")?.focus({ preventScroll: true }));
  await page.keyboard.press("Tab");
  await expect(trigger(page)).toBeFocused();
  await expect(trigger(page)).toHaveCSS("opacity", "1");
  await page.keyboard.press("Enter");
  await expect(items(page).first()).toBeFocused();
  await expect(page.locator("[data-slot=tooltip-content]")).toHaveText("Document");
  await page.keyboard.press("Escape");
  await expect(items(page)).toHaveCount(0);
  await expect(trigger(page)).toBeFocused();
  await expect(trigger(page)).toHaveCSS("opacity", "1");
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`a long word takes more lines on a small phone, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, "LongNames", { dir });
    const name = await boxOf(page.locator("[data-slot=speed-dial-item-label]").first());
    expect(name.x).toBeGreaterThanOrEqual(0);
    expect(name.x + name.width).toBeLessThanOrEqual(320);
    // Nothing of it is cut off by the list, which scrolls.
    const list = page.getByRole("menu");
    expect(await list.evaluate((menu) => menu.scrollWidth - menu.clientWidth)).toBe(0);
  });
}
