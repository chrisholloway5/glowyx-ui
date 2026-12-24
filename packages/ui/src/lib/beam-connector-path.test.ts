import { describe, expect, it } from "vitest";
import { type BeamPathOptions, beamPath, nearestSides } from "./beam-connector-path.js";
import type { OffsetBox } from "./offset-box.js";

const box = (x: number, y: number, width = 100, height = 40): OffsetBox => ({
  x,
  y,
  width,
  height,
});
const plain: BeamPathOptions = {
  shape: "straight",
  bend: 0,
  fromSide: null,
  toSide: null,
  shift: 0,
  dashed: false,
  heads: { from: false, to: false },
};
const line = (from: OffsetBox, to: OffsetBox, options: Partial<BeamPathOptions> = {}) =>
  beamPath(from, to, { ...plain, ...options });
/** All numbers of a path, in pairs. */
const numbers = (d: string) => (d.match(/-?[\d.]+/g) ?? []).map(Number);

describe("nearestSides", () => {
  it.each([
    [box(300, 0), ["right", "left"]],
    [box(-300, 0), ["left", "right"]],
    [box(0, 200), ["bottom", "top"]],
    [box(0, -200), ["top", "bottom"]],
    // A wide box below: its middle is far to the right, and yet it lies below.
    [box(-50, 100, 1000), ["bottom", "top"]],
  ] as const)("finds the free ones towards %o", (to, sides) => {
    expect(nearestSides(box(0, 0), to)).toEqual(sides);
  });
});

describe("beamPath", () => {
  it("ends at the edges of the boxes", () => {
    const { d, length, axis, back } = line(box(0, 0), box(300, 0));
    expect(d).toBe("M100 20L300 20");
    expect(length).toBe(200);
    expect([axis, back]).toEqual(["x", false]);
    expect(line(box(300, 0), box(0, 0))).toMatchObject({ d: "M300 20L100 20", back: true });
    expect(line(box(0, 200), box(0, 0))).toMatchObject({ axis: "y", back: true });
  });

  it("curves out of each side, and is pulled aside by as much as asked", () => {
    expect(line(box(0, 0), box(300, 100), { shape: "curve" }).d).toBe(
      "M100 20C200 20 200 120 300 120",
    );
    // The middle of a straight line comes to lie 30 pixels lower.
    const bent = line(box(0, 0), box(300, 0), { bend: 30 });
    expect(bent.lane.y + bent.lane.height - 4).toBe(50);
  });

  it("goes in steps with round corners", () => {
    const { d, length } = line(box(0, 0), box(300, 100), { shape: "step" });
    expect(d).toMatch(/^M100 20L190 20C\S+ 20 200 \S+ 200 30L200 110C.*L300 120$/);
    expect(length).toBeGreaterThan(285);
    expect(length).toBeLessThan(300);
    expect(line(box(0, 0), box(300, 1), { shape: "step" }).d).toBe("M100 20L300 20");
  });

  it.each([
    ["right", "right"],
    ["left", "right"],
    ["top", "bottom"],
    ["bottom", "right"],
    ["left", "top"],
    ["right", "top"],
  ] as const)(
    "leaves by the %s and comes in by the %s, never through a box",
    (fromSide, toSide) => {
      const [from, to] = [box(0, 0), box(300, 200)];
      const { d } = line(from, to, { shape: "step", fromSide, toSide });
      expect(d).not.toMatch(/NaN|Infinity/);
      const values = numbers(d);
      for (const { x, y, width, height } of [from, to]) {
        for (let i = 0; i < values.length; i += 2) {
          const [left, top] = [values[i] as number, values[i + 1] as number];
          expect(left > x && left < x + width && top > y && top < y + height).toBe(false);
        }
      }
    },
  );

  it("sets arrows on the ends, just outside the boxes", () => {
    const { heads, d } = line(box(0, 0), box(300, 0), { heads: { from: true, to: true } });
    expect(d).toBe("M103 20L297 20");
    expect(heads).toBe("M108 16L103 20L108 24M292 24L297 20L292 16");
    expect(line(box(0, 0), box(300, 0)).heads).toBe("");
  });

  it("cuts itself into dashes over its whole length", () => {
    const { d, lane } = line(box(0, 0), box(300, 60), { shape: "step", dashed: true });
    expect(d.startsWith("M100 20L105 20M110 20L115 20")).toBe(true);
    expect(d.match(/M/g)?.length).toBeGreaterThan(20);
    expect(lane.d.match(/M/g)?.length).toBe(d.match(/M/g)?.length);
  });

  it("gives the light a lane round the line, with the line in it", () => {
    const { lane } = line(box(0, 0), box(300, 100), { shape: "curve" });
    expect(lane).toMatchObject({ x: 96, y: 16, width: 208, height: 108 });
    expect(lane.d).toBe("M4 4C104 4 104 104 204 104");
  });

  it.each(["straight", "curve", "step"] as const)("draws no slant of one pixel, %s", (shape) => {
    // Middles are whole pixels, so nodes that stand in line can be one apart.
    expect(numbers(line(box(0, 0), box(300, 1), { shape }).d).filter((_, i) => i % 2)).toEqual(
      expect.not.arrayContaining([21]),
    );
    expect(line(box(0, 0), box(-1, 200), { shape: "straight" }).d).toBe("M50 40L50 200");
  });

  it("moves aside for a second line", () => {
    expect(line(box(0, 0), box(300, 0), { shift: 8 }).d).toBe("M100 28L300 28");
    expect(line(box(0, 0), box(0, 200), { shift: 8 }).d).toBe("M58 40L58 200");
  });
});
