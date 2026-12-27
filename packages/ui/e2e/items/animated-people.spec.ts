import { expect, type Page, test } from "@playwright/test";
import { picture } from "../state-icons.js";
import { fixture } from "../support.js";

const open = fixture("../items/animated-people.fixture");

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
        for (const shape of icon.querySelectorAll<SVGGeometryElement>("path,circle")) {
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

/** Plays an icon and holds it at a time. */
const hold = (page: Page, name: string, time: number) =>
  page.getByTestId(name).evaluate((icon, time) => {
    icon.dispatchEvent(new PointerEvent("pointerenter"));
    for (const animation of icon.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = time;
    }
  }, time);

test("the second person steps back behind the first one, and is never seen through them", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  /** The pixels within the first person's outline. The icon is 96 pixels wide. */
  const within = await page.getByTestId("AnimatedUsersIcon").evaluate((icon) => {
    const [head, body] = icon.querySelectorAll<SVGGeometryElement>("[data-part]");
    return Array.from({ length: 96 * 96 }, (_, place) => place).filter((place) => {
      const point = new DOMPoint(((place % 96) + 0.5) / 4, (Math.floor(place / 96) + 0.5) / 4);
      return head?.isPointInFill(point) || body?.isPointInFill(point);
    });
  });
  const rest = await picture(page, "AnimatedUsersIcon");
  const empty = within.filter((place) => Number(rest.ink[place]) < 20);
  expect(empty.length).toBeGreaterThan(500);
  expect(rest.inked(21.75, 18)).toBe(true);
  for (let time = 50; time < 550; time += 50) {
    await hold(page, "AnimatedUsersIcon", time);
    const { ink } = await picture(page, "AnimatedUsersIcon");
    const seen = empty.filter((place) => Number(ink[place]) > 40);
    expect(seen.length, `${time} ms`).toBe(0);
  }
  await hold(page, "AnimatedUsersIcon", 192);
  expect((await picture(page, "AnimatedUsersIcon")).inked(21.75, 18)).toBe(false);
});

test("a fingerprint is drawn from its middle, and a line runs down the face", {
  tag: "@engines",
}, async ({ page }) => {
  await open(page);
  /** The four lines of the print, from the inside out, each in its middle. */
  const print = async () => {
    const { inked } = await picture(page, "AnimatedFingerprintIcon");
    return [inked(12, 8.25), inked(12, 5.25), inked(8, 3.3), inked(20.25, 11)];
  };
  expect(await print()).toEqual([true, true, true, true]);
  await hold(page, "AnimatedFingerprintIcon", 240);
  expect(await print()).toEqual([true, false, false, false]);

  /** Left of the mouth and the eyes, where nothing but the line comes: above, in the middle, below. */
  const scan = async () => {
    const { inked } = await picture(page, "AnimatedFaceScanIcon");
    return [inked(7, 8.25), inked(7, 12), inked(7, 15.75)];
  };
  expect(await scan()).toEqual([false, false, false]);
  await hold(page, "AnimatedFaceScanIcon", 140);
  expect(await scan()).toEqual([true, false, false]);
  await hold(page, "AnimatedFaceScanIcon", 560);
  expect(await scan()).toEqual([false, false, true]);
});
