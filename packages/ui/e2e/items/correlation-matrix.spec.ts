import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/correlation-matrix.fixture");

test("the cells of a few measures are wide enough for their numbers", async ({ page }) => {
  await open(page);
  const figures = await page.getByRole("figure").evaluateAll((all) =>
    all.map((figure) => {
      const values = [...figure.querySelectorAll('[data-slot="correlation-matrix-value"]')];
      const shown = values.filter((value) => value.checkVisibility());
      return {
        name: figure.getAttribute("aria-label"),
        values: values.length,
        shown: shown.length,
      };
    }),
  );
  expect(figures).toHaveLength(42);
  expect(figures.filter(({ values }) => values === 0)).toEqual([]);
  expect(figures.filter(({ values, shown }) => shown < values)).toEqual([]);
});
