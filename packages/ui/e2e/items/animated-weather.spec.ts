import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/animated-weather.fixture");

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
          for (let part = 0; part <= 24; part += 1) {
            const at = shape.getPointAtLength((length * part) / 24).matrixTransform(matrix);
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
