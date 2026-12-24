import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/sample-logo.fixture");

for (const dir of ["ltr", "rtl"] as const) {
  test(`a long name shortens in a narrow place and doesn't stick out, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    const found = await page.getByTestId("narrow").evaluate((box) => {
      const outer = box.getBoundingClientRect();
      return Array.from(box.querySelectorAll("[data-slot=sample-logo]"), (logo) => {
        const { left, right } = logo.getBoundingClientRect();
        const name = logo.querySelector<HTMLElement>("[data-slot=sample-logo-name]");
        return {
          inside: left >= outer.left - 0.5 && right <= outer.right + 0.5,
          shortened: !!name && name.scrollWidth > name.clientWidth,
          // The end is what goes, whichever way the page runs.
          direction: name && getComputedStyle(name).direction,
        };
      });
    });
    expect(found).toEqual(Array(3).fill({ inside: true, shortened: true, direction: "ltr" }));
  });
}

test("every mark fills about the same part of its box, in its middle", async ({ page }) => {
  await open(page);
  const marks = await page.locator("[data-slot=sample-mark]").evaluateAll((all) =>
    all.slice(0, 16).map((svg) => {
      const box = svg.getBoundingClientRect();
      const parts = Array.from(svg.querySelectorAll("path"), (path) =>
        path.getBoundingClientRect(),
      );
      const [left, top] = [
        Math.min(...parts.map((part) => part.left)),
        Math.min(...parts.map((part) => part.top)),
      ];
      const [right, bottom] = [
        Math.max(...parts.map((part) => part.right)),
        Math.max(...parts.map((part) => part.bottom)),
      ];
      return {
        size: Math.max(right - left, bottom - top) / box.width,
        x: (left + right) / 2 - (box.left + box.right) / 2,
        y: (top + bottom) / 2 - (box.top + box.bottom) / 2,
      };
    }),
  );
  expect(marks).toHaveLength(16);
  marks.forEach(({ size, x, y }, index) => {
    expect(size, `mark ${index + 1}`).toBeGreaterThan(0.72);
    expect(size, `mark ${index + 1}`).toBeLessThan(1.01);
    expect(Math.abs(x), `mark ${index + 1}`).toBeLessThan(2);
    expect(Math.abs(y), `mark ${index + 1}`).toBeLessThan(2);
  });
});
