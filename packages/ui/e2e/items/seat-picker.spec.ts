import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const openPage = fixture("../items/seat-picker.fixture");
const seat = (page: Page, row: string, number: number) =>
  page.getByRole("gridcell", { name: new RegExp(`^Row ${row}, seat ${number}, `) });
const chosen = (page: Page) => page.locator("output");
const widthOf = async (page: Page) => (await page.getByRole("grid").boundingBox())?.width ?? 0;
/** The middle of a seat, wherever the zoom has put it. */
const middleOf = async (page: Page, row: string, number: number) => {
  const box = await seat(page, row, number).boundingBox();
  if (!box) throw new Error("The seat isn't drawn.");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
/** Waits until the zoom stands still. */
const settle = async (page: Page) => {
  let last = -1;
  await expect
    .poll(async () => {
      const [before, now] = [last, await widthOf(page)];
      last = now;
      return Math.abs(before - now);
    })
    .toBeLessThan(0.01);
};

test("the arrows go from seat to seat, over the aisle and onto taken ones", async ({ page }) => {
  await openPage(page);
  await page.keyboard.press("Tab");
  await expect(seat(page, "A", 1)).toBeFocused();
  await expect(seat(page, "A", 1).locator("[data-ring]")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(seat(page, "A", 2)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(chosen(page)).toHaveText("none");
  await expect(page.locator("[data-slot=seat-picker-notice]")).toHaveText(
    "Row A, seat 2 is taken.",
  );
  await page.keyboard.press("ArrowDown");
  for (let i = 0; i < 9; i++) await page.keyboard.press("ArrowRight");
  await expect(seat(page, "B", 11)).toBeFocused();
  await page.keyboard.press("Space");
  await expect(chosen(page)).toHaveText("B-11");
  await page.keyboard.press("End");
  await expect(seat(page, "B", 20)).toBeFocused();
});

test("two quick presses choose a seat and let it go, and the plan stays", async ({ page }) => {
  await openPage(page);
  const width = await widthOf(page);
  const { x, y } = await middleOf(page, "C", 4);
  await page.mouse.click(x, y);
  await expect(chosen(page)).toHaveText("C-4");
  await page.mouse.dblclick(x, y);
  await expect(chosen(page)).toHaveText("C-4");
  await page.mouse.click(x, y);
  await expect(chosen(page)).toHaveText("none");
  expect(await widthOf(page)).toBeCloseTo(width, 0);
});

test("on a phone the first press comes closer, and the second one chooses", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openPage(page);
  const width = await widthOf(page);
  const first = await middleOf(page, "E", 7);
  await page.mouse.click(first.x, first.y);
  await expect.poll(() => widthOf(page)).toBeGreaterThan(width * 1.5);
  await settle(page);
  await expect(chosen(page)).toHaveText("none");

  // The seat that was meant is still in sight, and large enough for a finger.
  const box = await seat(page, "E", 7).locator(":scope > :first-child").boundingBox();
  expect(box?.width).toBeGreaterThan(24);
  const second = await middleOf(page, "E", 7);
  await page.mouse.click(second.x, second.y);
  await expect(chosen(page)).toHaveText("E-7");
});

test("the wheel scrolls the page, and zooms with Ctrl", async ({ page }) => {
  await openPage(page);
  const width = await widthOf(page);
  const { x, y } = await middleOf(page, "E", 10);
  await page.mouse.move(x, y);
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -300);
  await page.keyboard.up("Control");
  await expect.poll(() => widthOf(page)).toBeGreaterThan(width * 1.1);
  await settle(page);
  const closer = await widthOf(page);
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(50);
  expect(await widthOf(page)).toBeCloseTo(closer, 0);
});

test("the buttons zoom, and the focus brings a seat into sight", async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 800 });
  await openPage(page);
  const width = await widthOf(page);
  const closer = page.getByRole("button", { name: "Zoom in" });
  for (let i = 0; i < 3; i++) {
    await closer.click();
    await settle(page);
  }
  expect(await widthOf(page)).toBeGreaterThan(width * 2);

  await seat(page, "J", 1).focus();
  await page.keyboard.press("End");
  await expect(seat(page, "J", 20)).toBeFocused();
  await expect
    .poll(async () => {
      const frame = await page.locator("[data-slot=seat-picker-frame]").boundingBox();
      const { x, y } = await middleOf(page, "J", 20);
      if (!frame) return false;
      const isAcross = x > frame.x && x < frame.x + frame.width;
      return isAcross && y > frame.y && y < frame.y + frame.height;
    })
    .toBe(true);

  await page.getByRole("button", { name: "Show the whole plan" }).click();
  await expect.poll(() => widthOf(page)).toBeCloseTo(width, 0);
});
