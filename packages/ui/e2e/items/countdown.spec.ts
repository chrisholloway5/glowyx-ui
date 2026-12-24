import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/countdown.fixture");

const units = (timer: Locator) => timer.locator("[data-slot=countdown-unit]");
const boxes = (all: Locator) =>
  all.evaluateAll((elements) =>
    elements.map((element) => {
      const { left, top, width } = element.getBoundingClientRect();
      return { left, top: Math.round(top), right: left + width, width };
    }),
  );

for (const name of ["In a narrow card", "Rings in a narrow card"]) {
  test(`four units stay beside each other: ${name}`, async ({ page }) => {
    await open(page);
    const timer = page.getByRole("timer", { name, exact: true });
    const found = await boxes(units(timer));
    expect(new Set(found.map(({ top }) => top)).size).toBe(1);
    expect((found[3]?.right ?? 0) - (found[0]?.left ?? 0)).toBeLessThanOrEqual(230.5);
    // The numbers gave way as well: none is wider than its unit.
    const numbers = await boxes(timer.locator("[data-slot=countdown-digits]"));
    for (const [index, unit] of found.entries()) {
      expect(numbers[index]?.width).toBeLessThanOrEqual(unit.width);
    }
    const cut = await timer
      .locator("[data-slot=countdown-digits]")
      .evaluateAll((all) => all.some((each) => each.scrollWidth > each.clientWidth + 1));
    expect(cut).toBe(false);
  });
}

test("a tile is wider for three digits, and the others stay as they are", async ({ page }) => {
  await open(page);
  const found = await boxes(units(page.getByRole("timer", { name: "With room" })));
  expect(found.map(({ width }) => Math.round(width))).toEqual([90, 72, 72, 72]);
});

test("what stands at the end takes the place of the units", async ({ page }) => {
  await open(page);
  const timer = page.getByRole("timer", { name: "Over" });
  await expect(timer.getByText("Doors are open")).toBeVisible();
  await expect(units(timer).first()).toBeHidden();
});
