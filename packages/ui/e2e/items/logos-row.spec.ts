import { expect, type Page, test } from "@playwright/test";
import { openPiece } from "./page.js";

const show = { id: "logos-row", show: "block" };

const places = (page: Page) =>
  page.getByRole("listitem").evaluateAll((marks) =>
    marks.map((mark) => {
      const { top, left } = mark.getBoundingClientRect();
      return { top: Math.round(top), left: Math.round(left) };
    }),
  );
const count = (all: { top: number; left: number }[], side: "top" | "left") =>
  new Set(all.map((one) => one[side])).size;

test("six marks stand in one row, on a tablet in two of three, and on a phone in pairs", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openPiece(page, show);
  await expect(
    page.getByRole("list", { name: "Houses that plan their evenings with us" }),
  ).toBeVisible();
  expect(count(await places(page), "top")).toBe(1);
  await page.setViewportSize({ width: 768, height: 720 });
  expect([count(await places(page), "top"), count(await places(page), "left")]).toEqual([2, 3]);
  await page.setViewportSize({ width: 360, height: 720 });
  expect(count(await places(page), "top")).toBe(3);
});

for (const width of [240, 320, 672, 1024])
  test(`no name is cut at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await openPiece(page, show);
    const cut = await page
      .getByRole("listitem")
      .locator("*")
      .evaluateAll((all) =>
        all.filter((one) => one.scrollWidth > one.clientWidth + 1).map((one) => one.textContent),
      );
    expect(cut).toEqual([]);
  });

test("no mark stands alone in the last row, however many there are", async ({ page }) => {
  for (const many of [3, 4, 5, 6, 7, 8]) {
    const logos = Array.from({ length: many }, (_, index) => ({
      name: `Firm ${index}`,
      logo: `Firm ${index}`,
    }));
    await openPiece(page, show, { props: { logos } });
    for (const width of [720, 960, 1280]) {
      await page.setViewportSize({ width, height: 720 });
      const tops = (await places(page)).map(({ top }) => top);
      const last = tops.filter((top) => top === tops.at(-1)).length;
      expect(last, `${many} at ${width}`).toBeGreaterThan(1);
    }
  }
});

test("stands beside its sentence in two rows", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openPiece(page, show, { props: { look: "beside" } });
  expect([count(await places(page), "top"), count(await places(page), "left")]).toEqual([2, 3]);
});
