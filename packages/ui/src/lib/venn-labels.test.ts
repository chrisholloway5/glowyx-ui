import { describe, expect, it } from "vitest";
import { equalCircles, vennCircles } from "./venn-circles.js";
import { roomiest, vennAspect, vennPlot } from "./venn-labels.js";
import { vennNumbers } from "./venn-sets.js";

const plot = (sets: number[], shared: { mask: number; size: number }[], names: number[]) => {
  const { sizes, parts } = vennNumbers(sets, shared);
  const circles = vennCircles(sizes, parts);
  const height = 400 / vennAspect(circles);
  const masks = parts.flatMap((part, mask) => (part > 0 ? [mask] : []));
  return {
    height,
    masks,
    ...vennPlot({
      circles,
      names,
      parts: masks.map((mask) => ({
        mask,
        texts: [
          { width: 90, height: 48 },
          { width: 30, height: 16 },
        ],
      })),
      width: 400,
      height,
      line: 16,
    }),
  };
};

describe("vennPlot", () => {
  it("keeps circles and names inside the plot", () => {
    const { circles, names, height } = plot([165, 120], [{ mask: 3, size: 45 }], [60, 40]);
    for (const { x, y, r } of circles) {
      expect(x - r).toBeGreaterThanOrEqual(0);
      expect(x + r).toBeLessThanOrEqual(400);
      expect(y - r).toBeGreaterThanOrEqual(0);
      expect(y + r).toBeLessThanOrEqual(height);
    }
    const [first, second] = names;
    if (!first || !second) throw new Error("Two sets have two names.");
    expect(second.x - first.x).toBeGreaterThan(50);
    expect([first.line, second.line]).toEqual([null, null]);
  });

  it("lets no two names lie on each other, however long", () => {
    for (const [sizes, size] of [
      [[1000, 30], 12],
      [[1000, 200], 200],
      [[100, 100], 99],
    ] as const) {
      const { names } = plot([...sizes], [{ mask: 3, size }], [900, 900]);
      const [first, second] = [...names].sort((a, b) => a.x - b.x);
      if (!first || !second) throw new Error("Two sets have two names.");
      expect(first.x - first.width / 2).toBeGreaterThanOrEqual(0);
      expect(first.x + first.width / 2).toBeLessThan(second.x - second.width / 2);
      expect(second.x + second.width / 2).toBeLessThanOrEqual(400);
    }
  });

  it("leads a line to a part that is too thin for its number", () => {
    const { parts, masks } = plot([100, 100], [{ mask: 3, size: 1 }], [40, 40]);
    const thin = parts[masks.indexOf(3)];
    expect(thin?.text?.line).toMatchObject({ toX: thin?.at.x, toY: thin?.at.y });
    expect(thin?.text?.choice).toBe(1);
    // The other parts have room for the longer text.
    expect(parts[masks.indexOf(1)]?.text).toMatchObject({ line: null, choice: 0 });
  });

  it("leads a line to a circle inside another", () => {
    const { names, circles } = plot([100, 20], [{ mask: 3, size: 20 }], [40, 40]);
    const line = names[1]?.line;
    const inner = circles[1];
    if (!line || !inner) throw new Error("The name of the inner one has a line.");
    expect(Math.hypot(line.toX - inner.x, line.toY - inner.y)).toBeCloseTo(inner.r);
  });

  it("writes the third name below", () => {
    const shared = [3, 5, 6].map((mask) => ({ mask, size: 30 }));
    const { names, circles } = plot(
      [100, 100, 100],
      [...shared, { mask: 7, size: 12 }],
      [40, 40, 40],
    );
    expect(names[2]?.y).toBeGreaterThan((circles[2]?.y ?? 0) + (circles[2]?.r ?? 0));
  });
});

it("finds the widest place in a part, where the whole text fits", () => {
  const circles = equalCircles(2);
  const lens = roomiest(circles, 3, { width: 0.2, height: 0.1 });
  expect(lens.x).toBeCloseTo(0.5, 1);
  expect(lens.y).toBeCloseTo(0, 1);
  expect(lens.room).toBeGreaterThan(0);
  expect(roomiest(circles, 3, { width: 1.4, height: 0.2 }).room).toBeLessThan(0);
});
