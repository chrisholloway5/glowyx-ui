import { expect, type Page, test } from "@playwright/test";
import { computedColor } from "../support.js";
import { itemPage } from "./page.js";

const { open } = itemPage("empty-illustrations");

test("each fits a parent of 96 px and keeps its ratio", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Pictures");
  const sizes = await page.locator("[data-narrow]").evaluateAll((all) =>
    all.map((svg) => {
      const { width, height } = svg.getBoundingClientRect();
      return `${width} by ${height}`;
    }),
  );
  expect(sizes).toEqual(Array.from({ length: 13 }, () => "96 by 72"));
});

test("no part of a picture is cut off", async ({ page }) => {
  await open(page, "Pictures");
  const cutOff = await page.locator("[data-as-drawn]").evaluateAll((all) => {
    for (const animation of document.getAnimations()) animation.finish();
    return all.map((svg) => {
      const frame = svg.getBoundingClientRect();
      const unit = frame.width / 200;
      return [...svg.querySelectorAll<SVGGraphicsElement>("path, rect, circle")]
        .filter((shape) => {
          const box = shape.getBoundingClientRect();
          const { stroke, strokeWidth } = getComputedStyle(shape);
          const line = stroke === "none" ? 0 : (Number.parseFloat(strokeWidth) / 2) * unit;
          return (
            box.left - line < frame.left ||
            box.right + line > frame.right ||
            box.top - line < frame.top ||
            box.bottom + line > frame.bottom
          );
        })
        .map((shape) => `${svg.getAttribute("data-as-drawn")}: ${shape.outerHTML}`);
    });
  });
  expect(cutOff).toEqual(Array.from({ length: 13 }, () => []));
});

/** The contrast of the dashed line in each tone with the page, and with the tint it runs over. */
const contrasts = (page: Page) =>
  page.locator("svg").evaluateAll((all) => {
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const luminance = (color: string) => {
      if (!context) throw new Error("No canvas");
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      const [r = 0, g = 0, b = 0] = [...context.getImageData(0, 0, 1, 1).data].map((value) =>
        value <= 10 ? value / 3294.6 : ((value / 255 + 0.055) / 1.055) ** 2.4,
      );
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    return all.flatMap((svg) => {
      const line = svg.querySelector("[stroke-dasharray]") as Element;
      const tint = svg.querySelector('[fill="var(--glowyx-art-soft)"]') as Element;
      const ink = luminance(getComputedStyle(line).stroke);
      return [getComputedStyle(document.body).backgroundColor, getComputedStyle(tint).fill].map(
        (ground) => {
          const paper = luminance(ground);
          return (Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05);
        },
      );
    });
  });

for (const dark of [false, true]) {
  test(`the dashed line can be seen in every tone, ${dark ? "dark" : "light"}`, async ({
    page,
  }) => {
    await open(page, "Tones", { dark });
    const found = await contrasts(page);
    expect(found).toHaveLength(6);
    for (const contrast of found) expect(contrast).toBeGreaterThan(3);
  });
}

test.describe("in forced colours", () => {
  test.use({ contextOptions: { forcedColors: "active" } });

  test("the dashed line has the colour of the text", async ({ page }) => {
    await open(page, "Tones");
    const lines = page.locator("[stroke-dasharray]");
    await expect(lines).toHaveCount(3);
    const text = await computedColor(page, "CanvasText");
    for (const line of await lines.all()) await expect(line).toHaveCSS("stroke", text);
  });
});
