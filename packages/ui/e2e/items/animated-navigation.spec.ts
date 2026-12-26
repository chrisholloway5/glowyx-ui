import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/animated-navigation.fixture");

test("nothing leaves the icon's box on its way, in the boldest line", async ({ page }) => {
  await open(page);
  const seen = await page.evaluate(() => {
    const outside: string[] = [];
    let moved = 0;
    for (const icon of document.querySelectorAll<SVGSVGElement>("svg[data-testid]")) {
      icon.dispatchEvent(new PointerEvent("pointerenter"));
      const box = icon.getBoundingClientRect();
      const unit = box.width / 24;
      const animations = icon.getAnimations({ subtree: true });
      if (animations.length > 0) moved += 1;
      const end = Math.max(
        ...animations.map((one) => Number(one.effect?.getComputedTiming().endTime)),
      );
      for (let step = 0; step < 20; step += 1) {
        for (const animation of animations) {
          animation.pause();
          animation.currentTime = (end * step) / 20;
        }
        for (const shape of icon.querySelectorAll<SVGGeometryElement>("path,circle,rect")) {
          if (getComputedStyle(shape).opacity === "0") continue;
          const matrix = shape.getScreenCTM() as DOMMatrix;
          const length = shape.getTotalLength();
          for (let part = 0; part <= 48; part += 1) {
            const at = shape.getPointAtLength((length * part) / 48).matrixTransform(matrix);
            const x = (at.x - box.x) / unit;
            const y = (at.y - box.y) / unit;
            // Half of a line of 2.5 units, and a tenth for rounding.
            if (Math.min(x, y, 24 - x, 24 - y) > 1.15) continue;
            outside.push(`${icon.dataset.testid} ${step}: ${x.toFixed(1)} ${y.toFixed(1)}`);
          }
        }
      }
    }
    return { outside, moved };
  });
  expect(seen).toEqual({ outside: [], moved: 12 });
});

test("the globe and the tiles change their sides, not their lines", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  /** The sizes of an icon's rectangles in units, after some of its time. */
  const sizes = (name: string, times: number[]) =>
    page.getByTestId(name).evaluate((icon, times) => {
      icon.dispatchEvent(new PointerEvent("pointerenter"));
      const animations = icon.getAnimations({ subtree: true });
      return times.map((time) => {
        for (const animation of animations) {
          animation.pause();
          animation.currentTime = time;
        }
        return Array.from(icon.querySelectorAll("rect"), (rect) => {
          const { width, height } = rect.getBBox();
          return [Math.round(width * 10) / 10, Math.round(height * 10) / 10];
        });
      });
    }, times);
  // As wide as the ring, then edge-on, and in the end as it was.
  const [start, wide, end] = await sizes("AnimatedGlobeIcon", [0, 215, 499]);
  expect(start).toEqual([[9, 18]]);
  expect(wide?.[0]?.[0]).toBeGreaterThan(17);
  expect(end?.[0]?.[0]).toBeCloseTo(9, 0);
  const [before, swapped] = await sizes("AnimatedDashboardIcon", [0, 250]);
  expect(before).toEqual([
    [8, 9.5],
    [8, 4.5],
    [6, 4.5],
    [6, 9.5],
  ]);
  expect(swapped).toEqual([
    [8, 4.5],
    [8, 9.5],
    [6, 9.5],
    [6, 4.5],
  ]);
});
