import { expect, type Locator, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";
import type {} from "./use-grid-cells.fixture.js";

const open = fixture("../items/use-grid-cells.fixture", "body{margin:8px}");
const everywhere = { tag: "@engines" };

const cell = (page: Page, name: string) => page.getByRole("gridcell", { name, exact: true });
const middleOf = async (locator: Locator) => {
  const box = await locator.boundingBox();
  if (!box) throw new Error("It has no box");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
const range = (page: Page) => page.evaluate(() => window.markedCells);

test("marks by dragging in any direction, and no text", everywhere, async ({ page }) => {
  await open(page);
  const from = await middleOf(cell(page, "3/2"));
  const to = await middleOf(cell(page, "1/1"));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 4 });
  expect(await range(page)).toBe("1:1>3:2");
  await page.mouse.up();
  await expect(cell(page, "1/1")).toBeFocused();
  // It is over: the mouse goes on without it.
  await page.mouse.move(from.x + 60, from.y, { steps: 2 });
  expect(await range(page)).toBe("1:1>3:2");
  expect(await page.evaluate(() => String(getSelection()))).toBe("");
  await cell(page, "4/3").click({ modifiers: ["Shift"] });
  expect(await range(page)).toBe("3:2>4:3");
});

test("ends a drag with Escape, and marks nothing after it", everywhere, async ({ page }) => {
  await open(page);
  const from = await middleOf(cell(page, "1/1"));
  const to = await middleOf(cell(page, "3/2"));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 4 });
  expect(await range(page)).toBe("1:1>3:2");
  await page.keyboard.press("Escape");
  expect(await range(page)).toBe("none");
  await page.mouse.move(from.x, from.y, { steps: 4 });
  await page.mouse.up();
  expect(await range(page)).toBe("none");
  await expect(cell(page, "3/2")).toBeFocused();
});

test("scrolls when a drag comes to the edge, and on past it", everywhere, async ({ page }) => {
  await open(page);
  const box = page.getByTestId("box");
  const area = await box.boundingBox();
  if (!area) throw new Error("It has no box");
  const from = await middleOf(cell(page, "1/1"));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(area.x + area.width + 20, area.y + area.height + 40, { steps: 4 });
  await expect.poll(() => box.evaluate((element) => element.scrollTop)).toBeGreaterThan(200);
  await expect.poll(() => range(page)).toMatch(/^1:1>\d\d:\d+$/);
  // Back up over the header, which covers the rows.
  await page.mouse.move(from.x, area.y + 5, { steps: 4 });
  await expect.poll(() => box.evaluate((element) => element.scrollTop)).toBe(0);
  await expect.poll(() => range(page)).toMatch(/^0:/);
  await page.mouse.up();
});

test("puts the focus on a row that has to be drawn first", everywhere, async ({ page }) => {
  await open(page);
  await cell(page, "v0/1").click();
  await page.keyboard.press("ControlOrMeta+End");
  await expect(cell(page, "v4999/1")).toBeFocused();
  await expect(cell(page, "v4999/1")).toBeInViewport({ ratio: 0.9 });
  await page.keyboard.press("PageUp");
  await expect(cell(page, "v4989/1")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(cell(page, "v4991/1")).toBeFocused();
});

test("is one stop for Tab, also far from the active cell", async ({ page }) => {
  await open(page);
  await page.getByTestId("virtual").evaluate((element) => element.scrollTo(0, 60_000));
  await expect(cell(page, "v2001/0")).toBeVisible();
  await page.getByRole("button", { name: "After" }).focus();
  await page.keyboard.press("Shift+Tab");
  const row = await page.evaluate(() => document.activeElement?.textContent);
  expect(row).toMatch(/^v(199|200)\d\/0$/);
});

test.describe("touch", () => {
  test.use({ hasTouch: true });

  test("pulls the range larger by its handle", async ({ page }) => {
    await open(page);
    await cell(page, "1/1").tap();
    expect(await range(page)).toBe("1:1>1:1");
    const from = await middleOf(page.locator("[data-range-handle=end]"));
    const to = await middleOf(cell(page, "3/2"));
    const finger = await page.context().newCDPSession(page);
    const touch = (type: string, points: { x: number; y: number }[]) =>
      finger.send("Input.dispatchTouchEvent", { type: type as "touchStart", touchPoints: points });
    await touch("touchStart", [from]);
    for (const part of [0.3, 0.6, 1]) {
      await touch("touchMove", [
        { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part },
      ]);
    }
    await expect.poll(() => range(page)).toBe("1:1>3:2");
    await touch("touchEnd", []);
    await expect(cell(page, "3/2")).toBeFocused();
    expect(await page.getByTestId("box").evaluate((element) => element.scrollTop)).toBe(0);
  });
});
