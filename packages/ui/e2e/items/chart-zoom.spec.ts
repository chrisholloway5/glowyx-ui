import { type Browser, expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/chart-zoom.fixture");

const range = async (page: Page) =>
  JSON.parse((await page.getByTestId("range").textContent()) ?? "") as [number, number] | null;
const shown = async (page: Page) => (await range(page)) ?? [0, 100];
const width = async (page: Page) => {
  const [from, to] = await shown(page);
  return to - from;
};
async function plot(page: Page) {
  const box = await page.locator('[data-slot="area-chart-plot"]').boundingBox();
  if (!box) throw new Error("The plot has no box.");
  return box;
}
const title = (page: Page) => page.locator('[data-slot="chart-tooltip-title"]');
const middle = (page: Page) => page.getByRole("button", { name: "Middle" }).click();

test("Ctrl and the wheel zoom towards the pointer, and a plain wheel scrolls the page", async ({
  page,
}) => {
  await open(page);
  const { x, y, width: length } = await plot(page);
  await page.mouse.move(x + 0.7 * length - 9, y + 40);
  await page.mouse.move(x + 0.7 * length, y + 40);
  await expect(title(page)).toHaveText("70");
  await page.keyboard.down("Control");
  for (let turn = 0; turn < 4; turn++) await page.mouse.wheel(0, -100);
  await page.keyboard.up("Control");
  // Four steps, however the browser spreads them over its frames.
  await expect.poll(() => width(page)).toBeCloseTo(100 / Math.E, 0);
  const [from, to] = await shown(page);
  expect(from + 0.7 * (to - from)).toBeCloseTo(70, 0);
  // The rows moved under a resting pointer, and the tooltip is still on its own.
  await expect(title(page)).toHaveText("70");
  expect(await page.evaluate(() => scrollY)).toBe(0);

  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  expect(await shown(page)).toEqual([from, to]);
});

test("a drag moves along with the pointer, and stops at the end", async ({ page }) => {
  await open(page);
  await middle(page);
  const { x, y, width: length } = await plot(page);
  await page.mouse.move(x + 0.5 * length, y + 40);
  await expect(title(page)).toHaveText("50");
  await page.mouse.down();
  await page.mouse.move(x + 0.25 * length, y + 40, { steps: 5 });
  // A quarter of the twenty that show.
  await expect.poll(async () => (await shown(page))[0]).toBeCloseTo(45, 0);
  expect(await width(page)).toBeCloseTo(20, 5);
  await expect(title(page)).toHaveText("50");
  for (let pull = 0; pull < 5; pull++) {
    await page.mouse.up();
    await page.mouse.move(x + 0.95 * length, y + 40);
    await page.mouse.down();
    await page.mouse.move(x + 0.05 * length, y + 40, { steps: 3 });
  }
  await page.mouse.up();
  await expect.poll(async () => (await shown(page))[1]).toBeCloseTo(100, 5);
  expect(await width(page)).toBeCloseTo(20, 5);
  // Nothing of the axes was marked on the way.
  expect(await page.evaluate(() => String(getSelection()))).toBe("");
});

test("a drag marks the stretch it zooms to, and Escape lets go of it", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Select" }).click();
  const { x, y, width: length } = await plot(page);
  const mark = page.locator('[data-slot="chart-zoom-box"]');
  const pull = async () => {
    await page.mouse.move(x + 0.3 * length, y + 40);
    await page.mouse.down();
    await page.mouse.move(x + 0.6 * length, y + 60, { steps: 5 });
    const box = await mark.boundingBox();
    expect(box?.x).toBeCloseTo(x + 0.3 * length, -0.5);
    expect(box?.width).toBeCloseTo(0.3 * length, -0.5);
  };
  await pull();
  await page.keyboard.press("Escape");
  await expect(mark).toHaveCount(0);
  await page.mouse.up();
  expect(await range(page)).toBeNull();
  await pull();
  await page.mouse.up();
  await expect(mark).toHaveCount(0);
  const [from, to] = await shown(page);
  expect(from).toBeCloseTo(30, 0);
  expect(to).toBeCloseTo(60, 0);
});

test("the keys zoom around the row of the cursor, and move along", async ({ page }) => {
  await open(page);
  const slider = page.getByRole("slider", { name: "Load" });
  await slider.focus();
  await page.keyboard.press("Home");
  for (let step = 0; step < 4; step++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("+");
  await expect.poll(() => width(page)).toBeCloseTo(50, 5);
  await expect(title(page)).toHaveText("4");
  const [from] = await shown(page);
  await page.keyboard.press("Shift+ArrowRight");
  await expect.poll(async () => (await shown(page))[0]).toBeGreaterThan(from);
  await page.keyboard.press("0");
  await expect.poll(() => range(page)).toBeNull();
  await expect(slider).toBeFocused();
});

/** Fingers, as the browser itself sends them on: only Chromium lets a test do that. */
async function touchPage(browser: Browser) {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 700 } });
  await open(page);
  const session = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", ...points: [number, number][]) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    });
  return { page, touch };
}

test("two fingers zoom the chart and not the page, and one scrolls the page", async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium sends a test's fingers on.");
  const { page, touch } = await touchPage(browser);
  const { x, y, width: length } = await plot(page);
  const at = (share: number): [number, number] => [x + share * length, y + 60];
  await touch("touchStart", at(0.4), at(0.6));
  for (const by of [0.05, 0.1, 0.15, 0.2]) await touch("touchMove", at(0.4 - by), at(0.6 + by));
  await touch("touchEnd");
  // Three times as far apart, around the middle.
  await expect.poll(() => width(page)).toBeCloseTo(100 / 3, 0);
  const [from, to] = await shown(page);
  expect((from + to) / 2).toBeCloseTo(50, 0);
  expect(await page.evaluate(() => [visualViewport?.scale, scrollY])).toEqual([1, 0]);

  await touch("touchStart", [x + 100, y + 100]);
  for (const by of [20, 50, 80]) await touch("touchMove", [x + 100, y + 100 - by]);
  await touch("touchEnd");
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(20);
  expect(await shown(page)).toEqual([from, to]);
  await page.close();
});
