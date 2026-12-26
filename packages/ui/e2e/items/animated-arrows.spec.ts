import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/animated-arrows.fixture");

test("no line leaves the icon's box while it moves, and all come back", async ({ page }) => {
  await open(page);
  const icons = page.locator("[data-slot=animated-icon]");
  await expect(icons).toHaveCount(12);
  for (const icon of await icons.all()) {
    // In one go, so that a slow computer can't miss the half second that they move.
    const seen = await icon.evaluate((svg) => {
      svg.dispatchEvent(new PointerEvent("pointerenter"));
      const animations = svg.getAnimations({ subtree: true });
      for (const animation of animations) animation.pause();
      const shapes = [...svg.querySelectorAll<SVGGraphicsElement>("[data-part]")];
      const toIcon = (svg as SVGSVGElement).getScreenCTM()?.inverse() as DOMMatrix;
      /** The outermost points of the lines in units of the grid, half of the bold line included. */
      const reach = () => {
        const points = shapes.flatMap((shape) => {
          const { x, y, width, height } = shape.getBBox();
          const matrix = toIcon.multiply(shape.getScreenCTM() as DOMMatrix);
          return [
            [x, y],
            [x + width, y],
            [x, y + height],
            [x + width, y + height],
          ].map(([px, py]) => new DOMPoint(px, py).matrixTransform(matrix));
        });
        const all = points.flatMap(({ x, y }) => [x, y]);
        return [Math.min(...all) - 1.25, Math.max(...all) + 1.25];
      };
      let low = 24;
      let high = 0;
      for (let at = 0; at < 1; at += 0.05) {
        for (const animation of animations) {
          animation.currentTime = at * Number(animation.effect?.getComputedTiming().duration);
        }
        const [least = 0, most = 0] = reach();
        low = Math.min(low, least);
        high = Math.max(high, most);
      }
      for (const animation of animations) animation.cancel();
      return { moved: animations.length, low, high, rest: reach() };
    });
    const name = (await icon.getAttribute("data-testid")) ?? "";
    expect(seen.moved, name).toBeGreaterThan(0);
    expect(seen.low, name).toBeGreaterThanOrEqual(0);
    expect(seen.high, name).toBeLessThanOrEqual(24);
    // Two units clear at each edge at the regular weight, a little less at the bold one.
    expect(seen.rest[0], name).toBeGreaterThanOrEqual(1.7);
    expect(seen.rest[1], name).toBeLessThanOrEqual(22.3);
  }
});

test("a stretching shaft keeps its tail in place and its head on", async ({ page }) => {
  await open(page);
  for (const name of ["ArrowRight", "ArrowUpRight", "ArrowDown"]) {
    const apart = await page.getByTestId(name).evaluate((svg) => {
      const [shaft, head] = [...svg.querySelectorAll<SVGPathElement>("[data-part]")] as [
        SVGPathElement,
        SVGPathElement,
      ];
      const at = (path: SVGPathElement, share: number) =>
        path
          .getPointAtLength(path.getTotalLength() * share)
          .matrixTransform(path.getScreenCTM() as DOMMatrix);
      const tail = at(shaft, 0);
      svg.dispatchEvent(new PointerEvent("pointerenter"));
      const animations = svg.getAnimations({ subtree: true });
      for (const animation of animations) {
        animation.pause();
        animation.currentTime = 170;
      }
      const [end, tip, now] = [at(shaft, 1), at(head, 0.5), at(shaft, 0)];
      return {
        moved: animations.length,
        head: Math.hypot(end.x - tip.x, end.y - tip.y),
        tail: Math.hypot(now.x - tail.x, now.y - tail.y),
      };
    });
    expect(apart.moved, name).toBe(2);
    // In px of an icon of 96.
    expect(apart.head, name).toBeLessThan(0.3);
    expect(apart.tail, name).toBeLessThan(0.3);
  }
});
