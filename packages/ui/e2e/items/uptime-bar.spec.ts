import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/uptime-bar.fixture");

for (const [width, count] of [
  [320, 30],
  [600, 60],
  [900, 90],
] as const) {
  test(`shows ${count} bars at ${width}px, says as many, and the keys reach no more`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 600 });
    await open(page);
    const strip = page.getByTestId("ltr");
    await expect(strip.locator("[data-slot=uptime-bar-bar]:visible")).toHaveCount(count);
    await expect(strip.locator("[data-slot=uptime-bar-start]")).toHaveText(`${count} days ago`, {
      useInnerText: true,
    });
    await expect(strip.getByRole("slider")).toHaveAttribute("max", String(count - 1));
  });
}

test("has the newest at the end side, and the arrows go the way of the page", async ({ page }) => {
  await open(page);
  const strip = page.getByTestId("rtl");
  const newest = await strip.locator("[data-status=down]").boundingBox();
  const root = await strip.boundingBox();
  expect((newest?.x ?? 99) - (root?.x ?? 0)).toBeLessThan(2);
  const slider = strip.getByRole("slider");
  await slider.focus();
  await expect(slider).toHaveAttribute("aria-valuetext", "Day 90: Down");
  await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "Day 89: Up");
});
