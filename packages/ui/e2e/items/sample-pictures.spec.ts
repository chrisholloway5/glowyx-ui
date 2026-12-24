import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/sample-pictures.fixture");

/** The box of a picture, and where the drawing's own four edges are on the screen. */
const measure = (page: Page, name: string) =>
  page.getByTestId(name).evaluate((box) => {
    const drawing = box.querySelector<SVGSVGElement>("[viewBox]");
    const matrix = drawing?.querySelector<SVGGraphicsElement>("path")?.getScreenCTM();
    if (!matrix) throw new Error("It draws nothing");
    const from = new DOMPoint(0, 0).matrixTransform(matrix);
    const to = new DOMPoint(1200, 800).matrixTransform(matrix);
    const { left, right, top, bottom } = box.getBoundingClientRect();
    const picture = box.querySelector("svg")?.getBoundingClientRect();
    return {
      box: { left, right, top, bottom },
      picture: { width: picture?.width, height: picture?.height },
      size: { width: right - left, height: bottom - top },
      /** Where the quiet side and the subject's side of the drawing are. */
      quiet: from.x,
      subject: to.x,
      top: from.y,
      bottom: to.y,
    };
  });

for (const dir of ["ltr", "rtl"] as const) {
  test(`covers any box and keeps the side that focus names, ${dir}`, { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, { dir });
    for (const name of ["wide", "square", "tall", "start", "end"]) {
      const at = await measure(page, name);
      expect(at.picture, name).toEqual(at.size);
      expect(Math.min(at.quiet, at.subject), name).toBeLessThan(at.box.left + 0.5);
      expect(Math.max(at.quiet, at.subject), name).toBeGreaterThan(at.box.right - 0.5);
      expect(at.top, name).toBeLessThan(at.box.top + 0.5);
      expect(at.bottom, name).toBeGreaterThan(at.box.bottom - 0.5);
    }
    // The quiet third is where a line starts, in both directions, and `start` keeps it.
    const [start, end] = [await measure(page, "start"), await measure(page, "end")];
    const near = dir === "ltr" ? "left" : "right";
    const far = dir === "ltr" ? "right" : "left";
    expect(start.quiet).toBeCloseTo(start.box[near], 0);
    expect(end.subject).toBeCloseTo(end.box[far], 0);
  });
}

test("is a field with a diagonal in the wireframe mode", async ({ page }) => {
  await open(page);
  const picture = page.locator(".wireframe [data-slot=sample-picture]").first();
  await expect(picture.locator("[data-slot=sample-picture-drawing]")).toBeHidden();
  await expect(picture.locator("text")).toBeVisible();
  const usual = page.getByTestId("wide");
  await expect(usual.locator("[data-slot=sample-picture-drawing]")).toBeVisible();
  await expect(usual.locator("text")).toBeHidden();
});
