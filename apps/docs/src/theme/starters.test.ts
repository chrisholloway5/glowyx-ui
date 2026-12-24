import { expect, it } from "vitest";
import { exactOklch } from "./color.ts";
import { anyColour } from "./starters.ts";

it("gives colours of every hue that somebody could call a brand's, and no greys", () => {
  const hues = new Set<number>();
  for (let at = 0; at < 200; at += 1) {
    // The same numbers in every run, spread over all three.
    const numbers = [at * 0.618, at * 0.414, at * 0.732].map((each) => each % 1);
    const hex = anyColour(() => numbers.shift() ?? 0);
    expect(hex).toMatch(/^#[\da-f]{6}$/);
    const [l, c, h] = exactOklch(hex);
    expect(c, hex).toBeGreaterThan(0.06);
    expect(l, hex).toBeGreaterThan(0.4);
    expect(l, hex).toBeLessThan(0.8);
    hues.add(Math.floor(((h + 360) % 360) / 45));
  }
  expect(hues.size).toBe(8);
});
