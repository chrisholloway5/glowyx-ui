import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/split-layout.fixture", "body{margin:0}");
test.use({ viewport: { width: 1200, height: 600 } });

const parts = (page: Page, id: string) => {
  const split = page.getByTestId(id);
  return {
    main: split.locator("[data-slot=split-layout-main]"),
    aside: split.locator("[data-slot=split-layout-aside]"),
  };
};
async function boxOf(locator: Locator) {
  const { x = 0, y = 0, width = 0, height = 0 } = (await locator.boundingBox()) ?? {};
  return { x, y, width, height, right: x + width, bottom: y + height };
}

test("in a narrow place it stacks, however wide the window", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const { main, aside } = parts(page, "narrow");
  const [first, second] = [await boxOf(main), await boxOf(aside)];
  expect(first.width).toBe(400);
  expect(second.width).toBe(400);
  expect(second.y).toBeGreaterThan(first.bottom);
});

test("side by side the aside is 20rem and a wide table scrolls in the other part", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const { main, aside } = parts(page, "wide");
  const [first, second] = [await boxOf(main), await boxOf(aside)];
  expect(second.width).toBe(320);
  expect(second.right).toBe(1176);
  expect(first.width).toBe(1152 - 320 - 40);
  expect(second.y).toBe(first.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1200);
});

test("without an aside the main part has the whole width", async ({ page }) => {
  await open(page);
  expect((await boxOf(parts(page, "alone").main)).width).toBe(1152);
});

test("an aside that is taller than the window sticks and scrolls by itself", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.evaluate(() => scrollTo(0, 500));
  const group = page.getByRole("group", { name: "Wide" });
  // A rem from the top, less the room for a focus ring round what is in it.
  await expect.poll(async () => (await boxOf(group)).y).toBe(10);
  expect((await boxOf(group)).bottom).toBeLessThanOrEqual(600);
  const last = page.getByRole("button", { name: "Last of the aside" });
  await last.focus();
  await expect.poll(async () => (await boxOf(last)).bottom).toBeLessThanOrEqual(600);
  expect(await page.evaluate(() => scrollY)).toBe(500);
});

test("on paper everything stands below each other", async ({ page }) => {
  await open(page);
  await page.emulateMedia({ media: "print" });
  const { main, aside } = parts(page, "wide");
  await expect
    .poll(async () => (await boxOf(aside)).y - (await boxOf(main)).bottom)
    .toBeGreaterThan(0);
});

test("stacked, a sticky aside is no wider than the layout", async ({ page }) => {
  await open(page);
  const { x, right } = await boxOf(page.getByRole("group", { name: "Flush" }));
  expect([x, right]).toEqual([0, 600]);
});
