import { expect, type Locator, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/status.fixture");

const box = async (locator: Locator) => {
  const found = await locator.boundingBox();
  if (!found) throw new Error("It isn't on the page.");
  return found;
};

for (const variant of ["dot", "icon", "soft", "outline"]) {
  test(`${variant}: a long word wraps, with the mark on the first line`, async ({ page }) => {
    await open(page);
    const status = page.getByTestId(variant);
    const whole = await box(status);
    expect(whole.width).toBeLessThanOrEqual(120);
    expect(whole.height).toBeGreaterThan(55);
    expect(await status.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    const mark = await box(status.locator("[data-slot=status-mark] > *"));
    // The middle of a 20px line, below the pill's 2px.
    expect(Math.abs(mark.y + mark.height / 2 - whole.y - 10)).toBeLessThanOrEqual(2.5);
  });
}

test("shares the baseline of the text beside it, and has the height of its size", async ({
  page,
}) => {
  await open(page);
  const bottom = (locator: Locator) =>
    locator.evaluate((el) => {
      const probe = document.createElement("span");
      probe.style.cssText = "display:inline-block;width:0;height:0";
      el.append(probe);
      const { bottom } = probe.getBoundingClientRect();
      probe.remove();
      return bottom;
    });
  const word = page.getByTestId("in-line").locator("[data-slot=status-label]");
  expect(await bottom(word)).toBeCloseTo(await bottom(page.getByTestId("before")), 0);
  for (const [size, height] of Object.entries({ sm: 20, md: 24, lg: 28 })) {
    expect((await box(page.getByTestId(size))).height, size).toBeCloseTo(height, 1);
  }
});
