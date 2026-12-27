import { expect, type Page, test } from "@playwright/test";
import { picture } from "../state-icons.js";
import { fixture } from "../support.js";

const open = fixture("../items/animated-files.fixture");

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
  expect(seen).toEqual({ outside: [], moved: 10 });
});

/** Plays an icon and holds it at a time. */
const hold = (page: Page, name: string, time: number) =>
  page.getByTestId(name).evaluate((icon, time) => {
    icon.dispatchEvent(new PointerEvent("pointerenter"));
    for (const animation of icon.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = time;
    }
  }, time);

for (const dir of ["ltr", "rtl"] as const) {
  test(`a text is written from where people begin to read, ${dir}`, { tag: "@engines" }, async ({
    page,
  }) => {
    await open(page, { dir });
    const seen = async () => {
      const { inked } = await picture(page, "AnimatedFileTextIcon");
      // Both ends of the first line and of the second, and the folded corner.
      return [inked(8.5, 12.75), inked(15.5, 12.75), inked(8.5, 17.25), inked(15.5, 17.25)];
    };
    const left = dir === "ltr";
    expect(await seen()).toEqual([true, true, left, !left]);
    await hold(page, "AnimatedFileTextIcon", 125);
    expect(await seen()).toEqual([left, !left, false, false]);
    // The sheet itself isn't turned round: its folded corner is at the right.
    const { inked } = await picture(page, "AnimatedFileTextIcon");
    expect([inked(18, 3), inked(6.2, 3)]).toEqual([false, true]);
  });
}

test("the front of the folder begins and ends on the folder's own lines", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  /** The folder's upper edge, the front's when it is open, the lower one, and the side behind it. */
  const lines = ({ inked }: Awaited<ReturnType<typeof picture>>) => [
    inked(13, 6.75),
    inked(13, 10.5),
    inked(13, 20.25),
    inked(2.25, 15.25),
  ];
  const rest = await picture(page, "AnimatedFolderIcon");
  expect(lines(rest)).toEqual([true, false, true, true]);
  for (const time of [0.1, 499.9]) {
    await hold(page, "AnimatedFolderIcon", time);
    const { ink } = await picture(page, "AnimatedFolderIcon");
    const missing = rest.ink.filter((value, place) => value > 200 && Number(ink[place]) < 100);
    expect(missing.length, `${time} ms`).toBe(0);
  }
  await hold(page, "AnimatedFolderIcon", 225);
  expect(lines(await picture(page, "AnimatedFolderIcon"))).toEqual([true, true, true, false]);
});
