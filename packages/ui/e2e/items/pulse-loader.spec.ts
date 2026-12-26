import { expect, test } from "@playwright/test";
import { fixture } from "../support.js";

const open = fixture("../items/pulse-loader.fixture");
const variants = ["ripple", "breathe", "orbit", "radar"] as const;

test("the light never leaves its box, and the middle never moves", { tag: "@engines" }, async ({
  page,
}) => {
  await open(page);
  for (const id of variants) {
    const seen = await page.getByTestId(id).evaluate((box, child) => {
      const middle = document.querySelector(`[data-testid=${child}]`) as HTMLElement;
      const animations = box.getAnimations({ subtree: true });
      for (const animation of animations) animation.pause();
      const rooms = new Set<string>();
      const middles = new Set<string>();
      for (let at = 0; at < 1; at += 0.09) {
        for (const animation of animations) {
          const { duration, delay } = animation.effect?.getComputedTiming() ?? {};
          animation.currentTime = (delay ?? 0) + (1 + at) * Number(duration);
        }
        rooms.add(`${box.scrollWidth} ${box.scrollHeight}`);
        const { x, y, width, height } = middle.getBoundingClientRect();
        middles.add([x, y, width, height].join(" "));
      }
      return { animations: animations.length, rooms: [...rooms], middles: middles.size };
    }, `${id}-child`);
    expect(seen.animations, id).toBeGreaterThan(0);
    expect(seen.rooms, id).toEqual(["96 96"]);
    expect(seen.middles, id).toBe(1);
  }
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("shows still rings, one round the other", async ({ page }) => {
    await open(page);
    const rings = await page.getByTestId("ripple").evaluate((box) => ({
      moving: box.getAnimations({ subtree: true }).length,
      widths: [...box.querySelectorAll("[data-slot=pulse-loader-ring]")].map((ring) =>
        Math.round(ring.getBoundingClientRect().width),
      ),
    }));
    expect(rings).toEqual({ moving: 0, widths: [64, 80, 96] });
  });
});
