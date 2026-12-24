import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/site-footer.fixture", "body{margin:0}");

const placeOf = async (page: Page, footer: string, heading: string) => {
  const box = await page.getByTestId(footer).getByRole("heading", { name: heading }).boundingBox();
  return { x: Math.round(box?.x ?? -1), y: Math.round(box?.y ?? -1) };
};

test("on a narrow phone the groups stand two by two", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  const [first, second, third] = [
    await placeOf(page, "open", "Product"),
    await placeOf(page, "open", "Company"),
    await placeOf(page, "open", "Help"),
  ];
  expect(second.y).toBe(first.y);
  expect(second.x).toBeGreaterThan(first.x);
  expect(third.x).toBe(first.x);
  expect(third.y).toBeGreaterThan(first.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("folded groups open one by one on a phone", { tag: "@engines" }, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  const footer = page.getByTestId("fold");
  await expect(footer.getByRole("link")).toHaveCount(0);
  const button = footer.getByRole("button", { name: "Help" });
  expect((await button.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await button.click();
  await expect(footer.getByRole("link")).toHaveCount(2);
});

test("from 640px on they are open, and their headings are no buttons", {
  tag: "@engines",
}, async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 700 });
  await open(page);
  const footer = page.getByTestId("fold");
  await expect(footer.getByRole("button")).toHaveCount(0);
  await expect(footer.getByRole("heading")).toHaveCount(4);
  await expect(footer.getByRole("link")).toHaveCount(8);
});
