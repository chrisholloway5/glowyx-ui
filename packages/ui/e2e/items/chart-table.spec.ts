import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/chart-table.fixture");

for (const dir of ["ltr", "rtl"] as const) {
  test(`the names stay in view while the numbers scroll by, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 600 });
    await open(page, { dir });
    const name = page.getByRole("rowheader", { name: "Old Town" });
    const number = page.getByRole("cell").first();
    const [nameAt, numberAt] = [await name.boundingBox(), await number.boundingBox()];
    await page.getByRole("table").evaluate(
      (table, sign) => {
        for (let el: Element | null = table; el; el = el.parentElement) {
          if (el.scrollWidth > el.clientWidth)
            el.scrollBy({ left: 200 * sign, behavior: "instant" });
        }
      },
      dir === "rtl" ? -1 : 1,
    );
    expect(Math.abs(((await number.boundingBox())?.x ?? 0) - (numberAt?.x ?? 0))).toBeGreaterThan(
      150,
    );
    expect((await name.boundingBox())?.x).toBeCloseTo(nameAt?.x ?? Number.NaN, 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
}
