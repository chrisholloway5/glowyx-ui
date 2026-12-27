import { expect, type Page, test } from "@playwright/test";
import { computedColor, fixture } from "../support.js";
import { needs } from "./engines.js";

const open = fixture("../items/overlay-frame.fixture");

/** The parts of one of the fixture's windows. */
const parts = (page: Page, name: string) => {
  const room = page.getByTestId(name);
  const part = (slot: string) => room.locator(`[data-slot=${slot}]`);
  return {
    room,
    window: part("window"),
    head: part("head"),
    body: part("body"),
    foot: part("foot"),
  };
};

const box = async (locator: ReturnType<Page["locator"]>) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It has no box");
  return { ...found, bottom: found.y + found.height };
};

const scrollTo = (locator: ReturnType<Page["locator"]>, top: number) =>
  locator.evaluate((element, top) => element.scrollTo({ top, behavior: "instant" }), top);

/** The colours of the body's two lines. */
const linesOf = (body: ReturnType<Page["locator"]>) =>
  body.evaluate((element) => {
    const { borderTopColor, borderBottomColor } = getComputedStyle(element);
    return [borderTopColor, borderBottomColor];
  });

test("head and foot stay in view with 100 lines between them", async ({ page }) => {
  await open(page);
  const { room, window, head, body, foot } = parts(page, "long");
  const around = await box(room);
  expect((await box(window)).height).toBeCloseTo(around.height, 0);
  const before = [await box(head), await box(foot)];
  expect(before[1]?.bottom).toBeLessThanOrEqual(around.bottom + 0.5);
  await scrollTo(body, 10_000);
  expect(await body.evaluate((element) => element.scrollTop)).toBeGreaterThan(500);
  expect([await box(head), await box(foot)]).toEqual(before);
});

test("a short window is as high as its content", async ({ page }) => {
  await open(page);
  const { window, body } = parts(page, "short");
  expect((await box(window)).height).toBeLessThan(220);
  expect(await body.evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(0);
  // Without head and foot the body has the window's padding: 24 and 24, a line of text and the two lines.
  expect((await box(parts(page, "bare").window)).height).toBeGreaterThan(48 + 14);
});

test("a line shows only where there is more", async ({ page }) => {
  await open(page);
  const line = await computedColor(page, "var(--border)");
  const none = "rgba(0, 0, 0, 0)";
  const { body } = parts(page, "long");
  await expect.poll(() => linesOf(body)).toEqual([none, line]);
  await scrollTo(body, 100);
  await expect.poll(() => linesOf(body)).toEqual([line, line]);
  await scrollTo(body, 10_000);
  await expect.poll(() => linesOf(body)).toEqual([line, none]);
  expect(await linesOf(parts(page, "short").body)).toEqual([none, none]);
});

test("a divided head and foot have one line each, on the body's own", async ({ page }) => {
  await open(page);
  const { head, body, foot } = parts(page, "divided");
  const between = await box(body);
  expect((await box(head)).bottom).toBeCloseTo(between.y + 1, 1);
  expect((await box(foot)).y).toBeCloseTo(between.bottom - 1, 1);
});

test("a field that takes focus is all in view, with its label", async ({ page }) => {
  await open(page);
  const { body } = parts(page, "fields");
  const inside = async (label: string) => {
    const field = page.getByLabel(label);
    await expect(field).toBeFocused();
    const [area, input] = [await box(body), await box(field)];
    expect(input.bottom, label).toBeLessThan(area.bottom - 8);
    expect(input.y, label).toBeGreaterThan(area.y + 24);
  };
  await page.getByLabel("Name").focus();
  for (const label of ["Email", "Phone", "Street", "City", "Postcode", "Country", "Notes"]) {
    await page.keyboard.press("Tab");
    await inside(label);
  }
  for (const label of ["Country", "Postcode", "City", "Street", "Phone"]) {
    await page.keyboard.press("Shift+Tab");
    await inside(label);
  }
});

test("all of the window scrolls when little height is left", async ({ page }) => {
  await open(page);
  const { room, window, head, body, foot } = parts(page, "low");
  expect(await body.evaluate((element) => getComputedStyle(element).overflowY)).toBe("visible");
  await scrollTo(window, 10_000);
  const around = await box(room);
  expect((await box(head)).bottom).toBeLessThan(around.y);
  expect((await box(foot)).bottom).toBeLessThanOrEqual(around.bottom + 0.5);
});

test.describe("in forced colours", () => {
  test.use({ forcedColors: "active" });
  test("the lines are always there", async ({ page, browserName }) => {
    needs("forced colours", browserName);
    await open(page);
    const [above, below] = await linesOf(parts(page, "short").body);
    expect(above).toBe(below);
    expect(above).not.toBe("rgba(0, 0, 0, 0)");
  });
});
