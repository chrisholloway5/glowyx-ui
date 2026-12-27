import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/grid-loader.fixture");

test("every cell stands on whole pixels", async ({ page }) => {
  await open(page);
  const cells = await page
    .locator("[data-slot=grid-loader]:not([data-pattern=shuffle]) [data-slot=grid-loader-cell]")
    .evaluateAll((all) =>
      all.map((cell) => {
        const { x, y, width, height } = cell.getBoundingClientRect();
        return [x, y, width, height];
      }),
    );
  expect(cells).toHaveLength(3 * (4 + 9 + 16 + 25));
  for (const cell of cells) for (const side of cell) expect(side % 1).toBeCloseTo(0, 3);
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`shuffle slides one square at a time, within the box and over no other, ${dir}`, async ({
    page,
  }) => {
    await open(page, { dir });
    const wrong = await page.getByTestId("shuffle").evaluate((root) => {
      const box = root.getBoundingClientRect();
      const cells = [...root.querySelectorAll("[data-slot=grid-loader-cell]")];
      const animations = root.getAnimations({ subtree: true });
      for (const animation of animations) animation.pause();
      const wrong: string[] = [];
      let before: string[] = [];
      for (let at = 0; at < 2400; at += 60) {
        for (const animation of animations) animation.currentTime = at;
        const rects = cells.map((cell) => cell.getBoundingClientRect());
        const places = rects.map(({ x, y }) => `${x} ${y}`);
        if (before.length && places.filter((place, i) => place !== before[i]).length > 1) {
          wrong.push(`${at}: more than one moves`);
        }
        before = places;
        rects.forEach((a, i) => {
          if (a.left < box.left - 0.1 || a.right > box.right + 0.1) wrong.push(`${at}: outside`);
          for (const b of rects.slice(i + 1)) {
            if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) {
              wrong.push(`${at}: one over another`);
            }
          }
        });
      }
      return animations.length === 3 ? wrong : ["it doesn't move"];
    });
    expect(wrong).toEqual([]);
  });
}
