import { type Browser, expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const show = fixture("../items/use-pan-zoom.fixture");
async function open(page: Page) {
  await show(page);
  await takeOver(page);
}
const takeOver = (page: Page) =>
  page.evaluate(() => (window as unknown as { takeOver: () => void }).takeOver());

const frame = (page: Page) => page.getByRole("group", { name: "Plan" });
const view = async (page: Page) =>
  JSON.parse((await page.getByRole("status").textContent()) ?? "") as {
    x: number;
    y: number;
    zoom: number;
  };
/** Where the content is, counted from the frame. */
const place = (page: Page) =>
  page.getByTestId("content").evaluate((content) => {
    const inner = content.getBoundingClientRect();
    const outer = content.parentElement?.getBoundingClientRect() as DOMRect;
    return {
      x: inner.left - outer.left,
      y: inner.top - outer.top,
      width: inner.width,
      height: inner.height,
    };
  });
const close = (value: number) => expect.closeTo(value, 0);

test("the server's page shows it whole and in the middle, and nothing moves after", {
  tag: "@engines",
}, async ({ page }) => {
  await show(page);
  const whole = { x: close(0), y: close(50), width: close(400), height: close(200) };
  expect(await place(page)).toEqual(whole);
  await takeOver(page);
  await page.waitForTimeout(100);
  expect(await place(page)).toEqual(whole);
});

test("zooms towards the pointer with Ctrl, and scrolls the page without", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  const box = await frame(page).boundingBox();
  if (!box) throw new Error("The frame has no box");
  // Halfway down: as long as it is lower than the frame, it stays in the middle.
  const at = { x: 300, y: 150 };
  await page.mouse.move(box.x + at.x, box.y + at.y);
  await page.keyboard.down("Control");
  for (let turn = 0; turn < 4; turn++) await page.mouse.wheel(0, -100);
  await page.keyboard.up("Control");
  // All four turns of it, however the browser spreads them over its frames.
  await expect.poll(async () => (await view(page)).zoom).toBeCloseTo(Math.E, 2);
  await page.waitForTimeout(50);
  // Three quarters along and half down it was under the pointer, and is.
  const now = await place(page);
  expect(now.x + 0.75 * now.width).toBeCloseTo(at.x, 0);
  expect(now.y + 0.5 * now.height).toBeCloseTo(at.y, 0);

  const { zoom } = await view(page);
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  expect((await view(page)).zoom).toBe(zoom);
});

test("a drag from a link moves the content and doesn't follow it, a click does", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Three" }).click();
  await expect.poll(async () => (await view(page)).zoom).toBe(3);
  const link = page.getByRole("link", { name: "The kitchen" });
  const box = await link.boundingBox();
  if (!box) throw new Error("The link has no box");
  const [x, y] = [box.x + 10, box.y + 10];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 80, y + 40, { steps: 5 });
  // Out of the frame and of its window, and it still follows.
  await page.mouse.move(x + 100, y + 500);
  await page.mouse.move(x + 80, y + 40);
  await page.mouse.up();
  const after = await link.boundingBox();
  // All but the 16 px of the first step, which made it a drag.
  expect(after?.x).toBeCloseTo(box.x + 64, 0);
  expect(await page.evaluate(() => [location.hash, String(getSelection())])).toEqual(["", ""]);
  await link.click();
  expect(await page.evaluate(() => location.hash)).toBe("#kitchen");
});

test("a drag in a field marks its text", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Three" }).click();
  await expect.poll(async () => (await view(page)).zoom).toBe(3);
  const before = await view(page);
  const box = await page.getByRole("textbox").boundingBox();
  if (!box) throw new Error("The field has no box");
  await page.mouse.move(box.x + 8, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 160, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  expect(await page.evaluate(() => String(getSelection()))).not.toBe("");
  expect(await view(page)).toEqual(before);
});

test("what the keyboard reaches out of view is moved into it, and the frame isn't scrolled", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  // By keyboard, so that the focus is one that shows. Safari's Tab passes over links by default.
  await page.getByRole("button", { name: "Three" }).press("Enter");
  await expect.poll(async () => (await view(page)).zoom).toBe(3);
  const shed = page.getByRole("link", { name: "Shed" });
  await expect(shed).not.toBeInViewport();
  await shed.focus();
  await expect
    .poll(async () => {
      const link = await shed.boundingBox();
      const around = await frame(page).boundingBox();
      if (!link || !around) throw new Error("Not drawn");
      return (
        link.x >= around.x &&
        link.y >= around.y &&
        link.x + link.width <= around.x + around.width &&
        link.y + link.height <= around.y + around.height
      );
    })
    .toBe(true);
  expect(await frame(page).evaluate((el) => [el.scrollLeft, el.scrollTop])).toEqual([0, 0]);
});

test("two quick presses enlarge it, and two more show it whole", async ({ page }) => {
  await open(page);
  await frame(page).dblclick({ position: { x: 60, y: 150 } });
  await expect.poll(async () => (await view(page)).zoom).toBe(2.5);
  await frame(page).dblclick({ position: { x: 60, y: 150 } });
  await expect.poll(() => view(page)).toEqual({ x: 0.5, y: 0.5, zoom: 1 });
});

/** Fingers, as the browser itself sends them on: only Chromium lets a test do that. */
async function touchPage(browser: Browser) {
  const page = await browser.newPage({ hasTouch: true });
  await open(page);
  const session = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", ...points: [number, number][]) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    });
  return { page, touch };
}

test("one finger scrolls the page past it", async ({ browser }) => {
  const { page, touch } = await touchPage(browser);
  await touch("touchStart", [200, 250]);
  for (let y = 240; y >= 100; y -= 20) await touch("touchMove", [200, y]);
  await touch("touchEnd");
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(50);
  expect(await view(page)).toEqual({ x: 0.5, y: 0.5, zoom: 1 });
  await page.close();
});

test("two fingers enlarge it, and then one moves it", async ({ browser }) => {
  const { page, touch } = await touchPage(browser);
  await touch("touchStart", [150, 150], [250, 150]);
  for (let by = 10; by <= 100; by += 10) {
    // Both also go down a little, which a browser could take for a scroll.
    await touch("touchMove", [150 - by, 150 + by / 4], [250 + by, 150 + by / 4]);
  }
  await touch("touchEnd");
  await expect.poll(async () => (await view(page)).zoom).toBeCloseTo(3, 1);
  expect(await page.evaluate(() => [scrollY, visualViewport?.scale])).toEqual([0, 1]);

  const before = await view(page);
  await touch("touchStart", [200, 250]);
  for (let y = 240; y >= 160; y -= 10) await touch("touchMove", [200, y]);
  await touch("touchEnd");
  await expect.poll(async () => (await view(page)).y).toBeGreaterThan(before.y);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.close();
});
