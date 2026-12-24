import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/product-illustrations.fixture");

test("each fits a parent of 96 px and keeps its ratio", async ({ page }) => {
  await open(page);
  await expect(page.locator(".narrow")).toHaveCount(10);
  const sizes = await page
    .locator(".narrow")
    .evaluateAll((all) =>
      all.map((svg) => [svg.getBoundingClientRect().width, svg.getBoundingClientRect().height]),
    );
  for (const size of sizes) expect(size).toEqual([96, 72]);
});

/** For each picture, the shapes that reach over the edge of its grid, where they would be cut off. */
const cutOff = (page: Page) =>
  page.locator(".as-drawn").evaluateAll((all) => {
    for (const animation of document.getAnimations()) animation.finish();
    return all.map((svg) => {
      const frame = svg.getBoundingClientRect();
      const unit = frame.width / 200;
      return [...svg.querySelectorAll<SVGGraphicsElement>("path, rect, circle")]
        .filter((shape) => {
          const box = shape.getBoundingClientRect();
          const style = getComputedStyle(shape);
          const line =
            style.stroke === "none" ? 0 : (Number.parseFloat(style.strokeWidth) / 2) * unit;
          return (
            box.left - line < frame.left ||
            box.right + line > frame.right ||
            box.top - line < frame.top ||
            box.bottom + line > frame.bottom
          );
        })
        .map((shape) => shape.outerHTML);
    });
  });

test("no part of a picture is cut off", async ({ page }) => {
  await open(page);
  await expect(page.locator(".as-drawn")).toHaveCount(10);
  expect(await cutOff(page)).toEqual(Array.from({ length: 10 }, () => []));
});
