import { expect, type Page, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/dots-loader.fixture");

/** Where the dots are at ten moments of a round, from the start edge and the top of the loader's row. */
const places = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((root) => {
    const row = root.querySelector("[data-slot=dots-loader-row]") as HTMLElement;
    const box = row.getBoundingClientRect();
    const animations = root.getAnimations({ subtree: true });
    for (const animation of animations) animation.pause();
    return Array.from({ length: 10 }, (_, step) => {
      for (const animation of animations) animation.currentTime = 1200 + step * 120;
      return [...row.children].map((dot) => {
        const { left, right, top, bottom } = dot.getBoundingClientRect();
        return {
          left: left - box.left,
          right: box.right - right,
          top: top - box.top,
          bottom: box.bottom - bottom,
        };
      });
    });
  });

test("the dots stay in their box through the whole round", async ({ page }) => {
  await open(page);
  for (const variant of ["fade", "bounce", "scale", "slide"]) {
    for (const id of [variant, `${variant}-inline`]) {
      const moments = await places(page, id);
      for (const dot of moments.flat()) {
        // A hair of rounding.
        expect(Math.min(dot.left, dot.right, dot.top, dot.bottom), id).toBeGreaterThan(-0.1);
      }
      // They do move, but for a fade.
      const still = new Set(moments.map((moment) => JSON.stringify(moment))).size === 1;
      expect(still, id).toBe(variant === "fade");
    }
  }
});

for (const dir of ["ltr", "rtl"] as const) {
  test(`slide hands the dots on along the text, ${dir}`, async ({ page }) => {
    await open(page, { dir });
    const moments = await places(page, "slide");
    const way = (moments[4]?.[0]?.left ?? 0) - (moments[0]?.[0]?.left ?? 0);
    expect(Math.sign(way)).toBe(dir === "ltr" ? 1 : -1);
  });
}

test("inline dots stand on the baseline of their word and stay with it", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  // Any two of them would do for the baseline: an image without height stands on it.
  const bottoms = await page.getByTestId("fade-inline").evaluate((root) => {
    const mark = document.createElement("img");
    mark.style.cssText = "display:inline-block;width:1px;height:0;vertical-align:baseline";
    root.parentElement?.prepend(mark);
    const dot = root.querySelector("[data-slot=dots-loader-dot]") as HTMLElement;
    const bottoms = [mark, dot].map((element) => element.getBoundingClientRect().bottom);
    mark.remove();
    return bottoms;
  });
  expect(Math.abs((bottoms[0] ?? 0) - (bottoms[1] ?? 0))).toBeLessThan(1);

  // Narrower by one pixel at a time: in one of these widths the dots alone don't fit any more.
  const alone = await page.getByTestId("wrapping").evaluate((text) => {
    const dots = text.querySelector("[data-slot=dots-loader-row]") as HTMLElement;
    const word = document.createRange();
    const name = text.firstChild as Text;
    word.setStart(name, name.length - 1);
    word.setEnd(name, name.length);
    const wrong: number[] = [];
    for (let width = 230; width > 60; width -= 1) {
      text.style.width = `${width}px`;
      const letter = word.getBoundingClientRect();
      const { left, bottom } = dots.getBoundingClientRect();
      if (left < letter.right || bottom > letter.bottom) wrong.push(width);
    }
    return wrong;
  });
  expect(alone).toEqual([]);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("stands still as a row of whole dots", async ({ page }) => {
    await open(page);
    const row = await page.getByTestId("slide").evaluate((root) => ({
      moving: root.getAnimations({ subtree: true }).length,
      widths: [...root.querySelectorAll("[data-slot=dots-loader-dot]")].map(
        (dot) => dot.getBoundingClientRect().width,
      ),
    }));
    expect(row).toEqual({ moving: 0, widths: [10, 10, 10, 10, 10, 0] });
  });
});
