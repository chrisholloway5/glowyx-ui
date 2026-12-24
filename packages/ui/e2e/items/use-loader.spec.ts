import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/use-loader.fixture");

const box = (page: Page, id: string) =>
  page.locator(`#${id}`).evaluate((root) => {
    const { width, height } = root.getBoundingClientRect();
    const shapes = root.querySelector("[data-slot=blinker-shapes]") as HTMLElement;
    const inner = shapes.getBoundingClientRect();
    return {
      width,
      height,
      shapes: [inner.width, inner.height],
      visibility: getComputedStyle(shapes).visibility,
    };
  });

test("a delay hides the shapes and keeps their room and the label", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  const shown = { width: 40, height: 40, shapes: [40, 40], visibility: "visible" };
  expect(await box(page, "at-once")).toEqual(shown);
  expect(await box(page, "late")).toEqual({ ...shown, visibility: "hidden" });
  await expect(page.locator("#late")).toMatchAriaSnapshot("- status: Loading");
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) animation.finish();
  });
  expect(await box(page, "late")).toEqual(shown);
});
