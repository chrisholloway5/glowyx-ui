import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/animated-transfers.fixture");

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
      // The plane does leave it, and is cut off there: the next test.
      if (icon.dataset.testid === "AnimatedSendIcon") continue;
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

test("the plane is cut off by its own box, not painted over what is beside it", async ({
  page,
}) => {
  await open(page);
  const plane = page.getByTestId("AnimatedSendIcon");
  await expect(plane).toHaveCSS("overflow", /hidden|clip/);
  /** What is painted in a wide frame around the icon while the plane is half out at a corner. */
  const box = await plane.boundingBox();
  if (!box) throw new Error("no icon");
  await page.evaluate(() => {
    for (const icon of document.querySelectorAll<SVGSVGElement>("svg[data-testid]")) {
      if (icon.dataset.testid !== "AnimatedSendIcon") icon.style.visibility = "hidden";
    }
  });
  const around = { x: box.x + box.width, y: box.y, width: 40, height: box.height };
  const empty = await page.screenshot({ clip: around });
  const part = await plane.evaluate((icon) => {
    icon.dispatchEvent(new PointerEvent("pointerenter"));
    for (const animation of icon.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = 250;
    }
    const shape = icon.querySelector("path") as SVGPathElement;
    return shape.getBoundingClientRect().right - icon.getBoundingClientRect().right;
  });
  expect(part).toBeGreaterThan(4);
  expect((await page.screenshot({ clip: around })).equals(empty)).toBe(true);
});
