import { expect, test } from "@playwright/test";
import { computedColor } from "../support.js";
import { itemPage } from "./page.js";

const { open } = itemPage("error-illustrations");

test("each fits a parent of 96 px and keeps its ratio", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Pictures");
  const sizes = await page.locator("[data-narrow]").evaluateAll((all) =>
    all.map((svg) => {
      const { width, height } = svg.getBoundingClientRect();
      return `${width} by ${height}`;
    }),
  );
  expect(sizes).toEqual(Array.from({ length: 10 }, () => "96 by 72"));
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
  expect(cutOff).toEqual(Array.from({ length: 10 }, () => []));
});

for (const dark of [false, true]) {
  test(`what is out of place can be seen on the page and on a card, ${dark ? "dark" : "light"}`, async ({
    page,
  }) => {
    await open(page, "Pictures", { dark });
    const found = await page.locator("[data-as-drawn=ForbiddenIllustration]").evaluate((svg) => {
      const context = document
        .createElement("canvas")
        .getContext("2d", { willReadFrequently: true });
      const luminance = (color: string) => {
        if (!context) throw new Error("No canvas");
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        const [r = 0, g = 0, b = 0] = [...context.getImageData(0, 0, 1, 1).data].map((value) =>
          value <= 10 ? value / 3294.6 : ((value / 255 + 0.055) / 1.055) ** 2.4,
        );
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const fillOf = (name: string) =>
        getComputedStyle(svg.querySelector(`[fill^="var(--glowyx-art-${name}"]`) as Element).fill;
      const ink = luminance(fillOf("warning"));
      return [getComputedStyle(document.body).backgroundColor, fillOf("surface")].map((ground) => {
        const paper = luminance(ground);
        return (Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05);
      });
    });
    for (const contrast of found) expect(contrast).toBeGreaterThan(3);
  });
}

test("without the library's styles they are grey, and as large as they should be", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page, "Sizes");
  const pictures = page.locator("svg");
  const widths = () =>
    pictures.evaluateAll((all) => all.map((svg) => svg.getBoundingClientRect().width));
  expect(await widths()).toEqual([96, 160, 240]);
  await page.evaluate(() => {
    for (const style of document.querySelectorAll("style")) style.remove();
  });
  expect(await widths()).toEqual([96, 160, 240]);
  const grey = "rgb(113, 113, 122)";
  await expect(pictures.first().locator("path").first()).toHaveCSS("stroke", grey);
  await expect(pictures.first().locator("[data-pop]")).toHaveCSS("stroke", grey);
  await expect(pictures.first().locator("rect").first()).toHaveCSS("fill", "rgb(255, 255, 255)");
});

test.describe("in forced colours", () => {
  test.use({ contextOptions: { forcedColors: "active" } });

  test("what is out of place has the colour of the text", async ({ page }) => {
    await open(page, "Sizes");
    const gears = page.locator("[data-pop]");
    await expect(gears).toHaveCount(3);
    const text = await computedColor(page, "CanvasText");
    for (const gear of await gears.all()) await expect(gear).toHaveCSS("stroke", text);
  });
});
