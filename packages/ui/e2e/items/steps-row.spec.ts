import { expect, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "steps-row", show: "block" };
const steps = (count: number) =>
  Array.from({ length: count }, (_, at) => ({
    time: `Day ${at + 1}`,
    title: at === 1 ? "A title that is so long that it needs three lines of its column" : "Short",
    text: "One line on what happens.",
  }));

const tops = (all: Element[], part: string) =>
  all.map((one) => Math.round(one.querySelector(part)?.getBoundingClientRect().top ?? -1));

test("texts begin in one line though one title is longer", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const count of [3, 4, 5]) {
    await openPiece(page, show, { props: { steps: steps(count) } });
    const found = await page.locator("ol > li").evaluateAll(tops, "div");
    expect(new Set(found).size).toBe(1);
  }
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`the line of a step ends just before the next number, ${dir}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openPiece(page, show, dir === "rtl" ? { dir } : {});
    const gaps = await page.locator("ol > li").evaluateAll((all) => {
      const box = (el: Element | undefined, part: string) =>
        el?.querySelector(part)?.getBoundingClientRect();
      return all.slice(0, -1).map((step, at) => {
        const line = box(step, "p");
        const next = box(all[at + 1], "[aria-hidden=true]");
        if (!line || !next) return -1;
        return Math.round(line.left < next.left ? next.left - line.right : line.left - next.right);
      });
    });
    expect(gaps).toEqual([12, 12]);
  });
}

test("on a phone the numbers stand below each other, and the words beside them", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await openPiece(page, show);
  const lefts = await page
    .locator("ol > li > [aria-hidden=true]")
    .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().left));
  expect(new Set(lefts).size).toBe(1);
  const heading = await page.locator("h3").first().boundingBox();
  expect(heading?.x).toBeGreaterThan((lefts[0] ?? 0) + 40);
});
