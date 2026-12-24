import { expect, type Locator, test } from "@playwright/test";
import sharp from "sharp";
import { fixture } from "../support.js";

const open = fixture("../items/repeat-mode-icon.fixture");

/** The luminance of the lightest and of the darkest pixel, as WCAG has it. */
async function contrast(icon: Locator) {
  const { data } = await sharp(await icon.screenshot())
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const linear = (value: number) =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  let [low, high] = [1, 0];
  for (let i = 0; i < data.length; i += 3) {
    const [r = 0, g = 0, b = 0] = [data[i], data[i + 1], data[i + 2]].map((value) =>
      linear((value ?? 0) / 255),
    );
    const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    [low, high] = [Math.min(low, light), Math.max(high, light)];
  }
  return (high + 0.05) / (low + 0.05);
}

for (const dark of [false, true]) {
  test(`the weaker lines keep 3:1 on a ${dark ? "dark" : "light"} page`, async ({ page }) => {
    await open(page, { dark });
    const weak = await contrast(page.getByTestId("off"));
    expect(weak).toBeGreaterThan(3);
    expect(await contrast(page.getByTestId("all"))).toBeGreaterThan(weak * 1.5);
  });
}

test("the shuffle arrows cross while their toggle is pressed", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  /** Where both middle lines end, in units of the grid. */
  const ends = () =>
    page.getByTestId("shuffle").evaluate(async (svg) => {
      await new Promise(requestAnimationFrame);
      await Promise.all(document.getAnimations().map(({ finished }) => finished));
      const box = (svg as SVGSVGElement).getScreenCTM();
      return Array.from(svg.querySelectorAll("[data-slot$=crossing]"), (line) => {
        const path = line as SVGPathElement;
        const drawn = Number.parseFloat(getComputedStyle(path).strokeDasharray);
        const end = path
          .getPointAtLength(drawn)
          .matrixTransform(path.getScreenCTM() ?? undefined)
          .matrixTransform(box?.inverse());
        return [Math.round(end.x * 10) / 10, Math.round(end.y * 10) / 10];
      });
    });
  expect(await ends()).toEqual([
    [15.5, 6],
    [15.5, 16],
  ]);
  await page.getByRole("button", { name: "Shuffle" }).click();
  expect(await ends()).toEqual([
    [15.5, 16],
    [15.5, 6],
  ]);
});
