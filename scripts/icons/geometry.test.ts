import { describe, expect, it } from "vitest";
import {
  arc,
  circle,
  crampedSides,
  distance,
  flatten,
  isInside,
  keepWhere,
  lengthOf,
  parsePath,
  polyline,
  rect,
  sample,
  subpathLength,
  toPathData,
  transform,
  turned,
} from "./geometry.ts";

const again = (d: string) => toPathData(parsePath(d));
const first = (d: string) => {
  const segment = parsePath(d)[0]?.segments[0];
  if (!segment) throw new Error("no segment");
  return segment;
};

describe("path data", () => {
  it("is read and written in every command, relative or absolute", () => {
    expect(again("M2 2h4v4H2z")).toBe("M2 2H6V6H2Z");
    expect(again("m2 2 4 0 0 4")).toBe("M2 2H6V6");
    expect(again("M2 2l3 4M8 8L9 9")).toBe("M2 2L5 6M8 8L9 9");
    expect(again("M2 10c0-4 8-4 8 0s8 4 8 0")).toBe("M2 10c0-4 8-4 8 0 0 4 8 4 8 0");
    expect(parsePath("M2 10q4-8 8 0t8 0")[0]?.segments).toHaveLength(2);
  });

  it("takes numbers and switches that run together", () => {
    expect(again("M2.5.5a2 2 0 012 2")).toBe("M2.5.5a2 2 0 0 1 2 2");
    expect(again("M1-1-2-3")).toBe("M1-1L-2-3");
  });

  it("says what it can't read", () => {
    expect(() => parsePath("M2 2L3")).toThrow("needs 2 numbers");
    expect(() => parsePath("M2 2X3 3")).toThrow('"X" isn\'t a path command');
    expect(() => parsePath("M2 2L3 #")).toThrow("isn't a number");
  });

  it("keeps an arc's middle on the right side, for all four ways round", () => {
    for (const [d, center] of [
      ["M0 0A5 5 0 0 1 5 5", [0, 5]],
      ["M0 0A5 5 0 0 0 5 5", [5, 0]],
      ["M0 0A5 5 0 1 1 5 5", [5, 0]],
      ["M0 0A5 5 0 1 0 5 5", [0, 5]],
    ] as const) {
      const segment = first(d);
      if (segment.kind !== "arc") throw new Error("not an arc");
      expect(segment.center[0]).toBeCloseTo(center[0]);
      expect(segment.center[1]).toBeCloseTo(center[1]);
      expect(lengthOf(segment)).toBeCloseTo((/ 0 1 [01] /.test(d) ? 1.5 : 0.5) * Math.PI * 5, 5);
    }
  });

  it("doesn't let rounding add up", () => {
    const steps = Array.from({ length: 300 }, () => "l.004 .004").join("");
    const written = parsePath(toPathData(parsePath(`M0 0${steps}`)));
    expect(written[0]?.segments.at(-1)?.to[0]).toBeCloseTo(1.2, 2);
  });
});

describe("a written arc", () => {
  it("stays where it is, although its ends and its radius are rounded", () => {
    const center = [12.003, 11.996] as const;
    for (const radius of [0.8, 1.125, 3.375, 10.875]) {
      for (const sweep of [0.5, 3, Math.PI, 3.3, 4.5, 6.2]) {
        for (let start = 0; start < 6; start += 0.7) {
          const segments = [arc(center, radius, start, sweep)];
          const written = parsePath(toPathData([{ segments, closed: false }]));
          const off = written
            .flatMap((one) => sample(one))
            .map((point) => Math.abs(distance(point, center) - radius));
          expect(Math.max(...off), `${radius} ${sweep} ${start}`).toBeLessThan(0.03);
        }
      }
    }
  });

  it("has a radius a little too short for its ends where it is half a circle", () => {
    expect(toPathData([circle(12, 12, 10.875)])).toBe(
      "M1.13 12a10.87 10.87 0 0 1 21.75 0A10.87 10.87 0 0 1 1.13 12Z",
    );
  });

  it("has a radius with another digit where two would move it", () => {
    const nearlyHalf = { segments: [arc([12, 12], 7.125, 0, 3)], closed: false };
    expect(toPathData([nearlyHalf])).toMatch(/^M19\.13 12A(7\.\d{3,}) \1 0 0 1 4\.95 13\.01$/);
  });
});

describe("shapes", () => {
  it("round a rectangle's corners with true arcs", () => {
    expect(toPathData([rect(3.75, 3.75, 16.5, 16.5, 3.75)])).toMatch(
      /^M3\.75 7\.5A3\.75 3\.75 0 0 1 7\.5 3\.75h9/,
    );
    expect(subpathLength(rect(0, 0, 10, 10, 2))).toBeCloseTo(4 * 6 + Math.PI * 4);
  });

  it("round a corner whichever way it turns, and leave the ends of an open line", () => {
    const zigzag = polyline(
      [
        [0, 0],
        [10, 0],
        [10, 10],
        [20, 10],
      ],
      2,
      false,
    );
    expect(zigzag.segments.map(({ kind }) => kind)).toEqual(["line", "arc", "line", "arc", "line"]);
    expect(zigzag.segments.at(-1)?.to).toEqual([20, 10]);
    expect(subpathLength(zigzag)).toBeCloseTo(8 + 6 + 8 + 2 * Math.PI);
  });

  it("name the sides that are too short for their corners", () => {
    expect(
      crampedSides(
        [
          [0, 0],
          [10, 0],
          [10, 3],
          [20, 3],
        ],
        2,
        false,
      ),
    ).toEqual(["10,0 to 10,3"]);
    expect(
      crampedSides(
        [
          [0, 0],
          [10, 0],
          [10, 4],
          [20, 4],
        ],
        2,
        false,
      ),
    ).toEqual([]);
  });

  it("know what lies inside them, and what lies in a hole", () => {
    const ring = [circle(12, 12, 9), circle(12, 12, 4)].map((one) => flatten(one));
    expect(isInside([12, 5], ring)).toBe(true);
    expect(isInside([12, 12], ring)).toBe(false);
    expect(isInside([1, 1], ring)).toBe(false);
  });

  it("turn with their arcs", () => {
    const [arrow] = transform(
      [
        polyline(
          [
            [3, 12],
            [21, 12],
          ],
          0,
          false,
        ),
      ],
      turned(270),
    );
    expect(arrow?.segments[0]?.to).toEqual([12, 3]);
    const quarter = transform(parsePath("M12 2a10 10 0 0 1 10 10"), turned(90));
    expect(toPathData(quarter)).toBe("M22 12A10 10 0 0 1 12 22");
  });
});

describe("keepWhere", () => {
  it("cuts a line where a place is blocked", () => {
    const [left, right, ...rest] = keepWhere(parsePath("M0 0H20"), ([x]) => x > 8 && x < 12);
    expect(left?.segments[0]?.to[0]).toBeCloseTo(8, 2);
    expect(right?.segments[0]?.from[0]).toBeCloseTo(12, 2);
    expect(rest).toEqual([]);
  });

  it("opens a closed shape and keeps the rest in one piece", () => {
    const kept = keepWhere([circle(12, 12, 9)], ([, y]) => y > 18);
    expect(kept).toHaveLength(1);
    expect(kept[0]?.closed).toBe(false);
  });

  it("drops crumbs and returns what it doesn't touch as it was", () => {
    expect(keepWhere(parsePath("M0 0H20"), ([x]) => x > 0.5)).toEqual([]);
    const whole = [circle(12, 12, 9)];
    expect(keepWhere(whole, () => false)[0]).toBe(whole[0]);
  });
});
