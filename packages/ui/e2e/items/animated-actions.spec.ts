import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/animated-actions.fixture");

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

test("in a menu they play when the arrow keys get to their item", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Options" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Rename" })).toBeFocused();
  const item = page.getByRole("menuitem", { name: "Delete" });
  // Noted where it begins: on a slow computer the movement may be over before anybody looks.
  await item.evaluate((element) => {
    const { animate } = Element.prototype;
    Element.prototype.animate = function (...how) {
      if (element.contains(this)) element.setAttribute("data-played", "");
      return animate.apply(this, how);
    };
  });
  await expect(item).not.toHaveAttribute("data-played");
  await page.keyboard.press("ArrowDown");
  await expect(item).toBeFocused();
  await expect(item).toHaveAttribute("data-played");
});

test("the bin's lid turns round its hinge at the right", async ({ page }) => {
  await open(page);
  const ends = await page.getByTestId("AnimatedTrashIcon").evaluate((icon: Element) => {
    const lid = icon.querySelector("path") as SVGPathElement;
    // The lid's line is the first 15 units of its drawing. At the very end of it, Firefox is at the handle.
    const at = (length: number) =>
      lid.getPointAtLength(length).matrixTransform(lid.getScreenCTM() as DOMMatrix).y;
    const shut = [at(0), at(14.9)];
    icon.dispatchEvent(new PointerEvent("pointerenter"));
    for (const animation of icon.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = 240;
    }
    return [at(0) - (shut[0] ?? 0), at(14.9) - (shut[1] ?? 0)].map(Math.round);
  });
  expect(ends[0]).toBeLessThan(-5);
  expect(ends[1]).toBeCloseTo(0);
});
