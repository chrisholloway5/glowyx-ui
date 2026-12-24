import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/payment-mark.fixture");

const open = async (page: Page) => {
  await page.route("http://shop.test/**", (route) => route.fulfill({ status: 404 }));
  await openPage(page);
};
const mark = (page: Page, name: string) => page.getByRole("img", { name, exact: true });
const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("not drawn");
  return found;
};
/** Whether the icon is inside the mark, and not on the line below, which is cut off. */
const showsIcon = async (page: Page, name: string) => {
  const outside = await box(mark(page, name));
  const icon = await box(mark(page, name).locator("[data-slot=payment-mark-fallback]"));
  return icon.y < outside.y + outside.height / 2;
};

test("your own mark takes the icon's place, and gives it back when its picture is broken", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  for (const name of ["Wide", "High", "Drawn"]) {
    await expect.poll(() => showsIcon(page, name), name).toBe(false);
  }
  await expect.poll(() => showsIcon(page, "Broken")).toBe(true);
  await expect.poll(() => showsIcon(page, "Missing")).toBe(true);
});

test("every mark has the same box, and what is in it stays inside", async ({ page }) => {
  await open(page);
  for (const name of ["Broken", "Wide", "High", "Drawn", "Letters", "Card"]) {
    const { width, height } = await box(mark(page, name));
    expect([Math.round(width), Math.round(height)], name).toEqual([38, 24]);
  }
  const outside = await box(mark(page, "Letters"));
  const letters = await box(mark(page, "Letters").locator("[data-slot=payment-mark-initials]"));
  expect(letters.width).toBeLessThanOrEqual(outside.width);
});
