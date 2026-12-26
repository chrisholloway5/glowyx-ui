import { expect, test } from "@playwright/test";
import { itemPage } from "./page.js";

const { open } = itemPage("sample-portraits");

test("fills a box of any shape and keeps the head in it", { tag: "@engines" }, async ({ page }) => {
  await open(page, "Boxes");
  for (const crop of ["head", "bust", "half"]) {
    const { box, picture, head } = await page.getByTestId(crop).evaluate((element) => {
      const matrix = element.querySelector<SVGGraphicsElement>("[viewBox] path")?.getScreenCTM();
      if (!matrix) throw new Error("It draws nothing");
      const middle = new DOMPoint(400, 320).matrixTransform(matrix);
      const picture = element.querySelector("svg")?.getBoundingClientRect();
      const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
      return {
        box: { left, right, top, bottom, width, height },
        picture: { width: picture?.width, height: picture?.height },
        head: { x: middle.x, y: middle.y },
      };
    });
    expect(picture, crop).toEqual({ width: box.width, height: box.height });
    expect(head.x, crop).toBeCloseTo((box.left + box.right) / 2, 0);
    expect(head.y, crop).toBeGreaterThan(box.top);
    expect(head.y, crop).toBeLessThan(box.bottom);
  }
});

test("is a field with its name in the wireframe mode", async ({ page }) => {
  await open(page, "Wireframe");
  const portraits = page.locator("[data-slot=sample-portrait]");
  await expect(portraits.first().locator("text")).toHaveText("Ines Farrow");
  await expect(portraits.first().locator("text")).toBeVisible();
  for (const i of [0, 1])
    await expect(portraits.nth(i).locator("[data-slot=sample-picture-drawing]")).toBeHidden();
});
