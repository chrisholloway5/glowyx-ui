import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/opinion-scale.fixture");

const steps = (page: Page, name: string) =>
  page
    .getByRole("radiogroup", { name })
    .getByRole("radio")
    .evaluateAll((all) =>
      all.map((step) => {
        const { x, y, width, height } = step.getBoundingClientRect();
        return { x: Math.round(x), y: Math.round(y), width, height };
      }),
    );

test("eleven numbers stand in one row, equally wide", async ({ page }) => {
  await open(page);
  const all = await steps(page, "Numbers");
  expect(all).toHaveLength(11);
  expect(new Set(all.map(({ y }) => y)).size).toBe(1);
  expect(new Set(all.map(({ width }) => Math.round(width))).size).toBeLessThanOrEqual(2);
});

test.describe("on a small screen", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("every step can be hit, and nothing sticks out", async ({ page }) => {
    await open(page);
    const numbers = await steps(page, "Numbers");
    for (const { width, height } of numbers) {
      expect(width).toBeGreaterThanOrEqual(24);
      expect(height).toBeGreaterThanOrEqual(24);
    }
    expect(new Set(numbers.map(({ y }) => y)).size).toBeLessThanOrEqual(2);
    // Words need their room: they stand below each other.
    const words = await steps(page, "Words");
    expect(new Set(words.map(({ x }) => x)).size).toBe(1);
    expect(new Set(words.map(({ y }) => y)).size).toBe(5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});
