import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import { fingersOn } from "./fingers.js";

const open = fixture("../items/chart-brush.fixture");

const range = async (page: Page) =>
  JSON.parse((await page.getByTestId("range").textContent()) ?? "") as [number, number] | null;
async function box(page: Page, selector: string) {
  const found = await page.locator(selector).boundingBox();
  if (!found) throw new Error(`${selector} has no box.`);
  return found;
}
const track = '[data-slot="chart-brush-track"]';
const window_ = '[data-slot="chart-brush-window"]';
const handle = (which: 0 | 1) => `[data-slot="chart-brush-handle"][data-end="${which}"]`;

test("the track stands under the plot, and the window at its share of it", async ({ page }) => {
  await open(page);
  const all = await box(page, track);
  const plot = await box(page, '[data-slot="area-chart-plot"]');
  expect(Math.abs(all.x - plot.x)).toBeLessThan(2);
  expect(Math.abs(all.width - plot.width)).toBeLessThan(2);
  const shown = await box(page, window_);
  expect(shown.x - all.x).toBeCloseTo(0.4 * all.width, 0);
  expect(shown.width).toBeCloseTo(0.2 * all.width, 0);
});

test("the ends are 24 px wide, and stand outside a window that is narrow", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Narrow" }).click();
  const [first, second] = [await box(page, handle(0)), await box(page, handle(1))];
  expect(first.width).toBeCloseTo(24, 0);
  expect(second.width).toBeCloseTo(24, 0);
  expect(first.x + first.width).toBeLessThanOrEqual(second.x + 0.5);
});

test("a drag of the body moves both ends, and a key moves one", async ({ page }) => {
  await open(page);
  const all = await box(page, track);
  const y = all.y + all.height / 2;
  await page.mouse.move(all.x + 0.5 * all.width, y);
  await page.mouse.down();
  await page.mouse.move(all.x + 0.7 * all.width, y, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => range(page)).toEqual([60, 80]);
  await page.getByRole("slider", { name: "Start" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => range(page)).toEqual([61, 80]);
  await page.keyboard.press("End");
  await expect.poll(() => range(page)).toEqual([78, 80]);
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true });

  test("a sideways finger moves the window, and an up and down one scrolls the page", async ({
    page,
  }) => {
    await open(page);
    const touch = await fingersOn(page);
    const all = await box(page, track);
    const y = all.y + all.height / 2;
    const at = (share: number, down = 0) => ({ x: all.x + share * all.width, y: y - down });
    await touch("touchStart", [at(0.5)]);
    for (const share of [0.55, 0.6, 0.7]) await touch("touchMove", [at(share)]);
    await touch("touchEnd", []);
    await expect.poll(() => range(page)).toEqual([60, 80]);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await touch("touchStart", [at(0.7)]);
    for (const up of [20, 60, 120]) await touch("touchMove", [at(0.7, up)]);
    await touch("touchEnd", []);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    expect(await range(page)).toEqual([60, 80]);
  });
});

test("a narrow window has a place to grasp between its ends, and moves by it", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Narrow" }).click();
  await expect.poll(() => range(page)).toEqual([49, 51]);
  const all = await box(page, track);
  const body = await box(page, '[data-slot="chart-brush-body"]');
  expect(body.width).toBeGreaterThanOrEqual(23.9);
  const [x, y] = [body.x + body.width / 2, body.y + body.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 0.2 * all.width, y, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => range(page)).toEqual([69, 71]);
});

test("a press on an end gives it the focus, and the keys go on from there", async ({ page }) => {
  await open(page);
  const end = await box(page, handle(1));
  const all = await box(page, track);
  const [x, y] = [end.x + end.width / 2, end.y + end.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 0.1 * all.width, y, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => range(page)).toEqual([40, 70]);
  await expect(page.getByRole("slider", { name: "End" })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => range(page)).toEqual([40, 69]);
});
