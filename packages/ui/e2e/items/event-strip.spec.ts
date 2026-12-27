import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/event-strip.fixture");

test("stands each name beside its row, and a pointer finds that row", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page);
  const strip = page.locator("[data-slot=event-strip]").first();
  const names = strip.locator("[data-slot=event-strip-name]");
  const rows = strip.locator("[data-slot=event-strip-row]");
  for (const i of [0, 1, 2]) {
    const name = await names.nth(i).boundingBox();
    const row = await rows.nth(i).boundingBox();
    expect(Math.abs((name?.y ?? 0) - (row?.y ?? 99))).toBeLessThan(1);
  }
  const second = await rows.nth(1).boundingBox();
  await page.mouse.move((second?.x ?? 0) + 40, (second?.y ?? 0) + (second?.height ?? 0) / 2);
  await expect(rows.nth(1)).toHaveAttribute("data-active", "");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("keeps the middle of its line in the middle, and the times apart, at 320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page);
  const strip = page.getByTestId("days");
  const lines = await strip.locator("[data-slot=event-strip-lines]").boundingBox();
  const texts = await strip.locator("[data-slot=event-strip-tick] > bdi:first-child").all();
  const boxes = await Promise.all(texts.map((text) => text.boundingBox()));
  expect(boxes).toHaveLength(3);
  const middle = (box: typeof lines) => (box?.x ?? 0) + (box?.width ?? 0) / 2;
  expect(Math.abs(middle(boxes[1] ?? null) - middle(lines))).toBeLessThan(2);
  for (const i of [1, 2]) {
    const before = boxes[i - 1];
    expect((before?.x ?? 0) + (before?.width ?? 0)).toBeLessThan(boxes[i]?.x ?? 0);
    expect(Math.abs((before?.y ?? 0) - (boxes[i]?.y ?? 99))).toBeLessThan(1);
  }
});

test("shows which stretch it speaks of, clear of the tooltip", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await open(page);
  const strip = page.locator("[data-slot=event-strip]").first();
  await strip.getByRole("slider").focus();
  await page.keyboard.press("ArrowRight");
  const active = await strip.locator("[data-slot=event-strip-active]").boundingBox();
  const row = await strip.locator("[data-slot=event-strip-row]").first().boundingBox();
  const tooltip = await strip.locator("[data-slot=chart-tooltip]").boundingBox();
  expect(active?.width ?? 0).toBeLessThan((row?.width ?? 0) / 4);
  expect(active?.width ?? 0).toBeGreaterThan(2);
  const isAbove = (tooltip?.y ?? 0) + (tooltip?.height ?? 0) <= (active?.y ?? 0);
  const isBelow = (tooltip?.y ?? 0) >= (active?.y ?? 0) + (active?.height ?? 0);
  expect(isAbove || isBelow).toBe(true);
});
