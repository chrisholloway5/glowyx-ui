import { describe, expect, it } from "vitest";
import {
  type Arc,
  arcPath,
  pointOnCircle,
  type Sector,
  sectorAt,
  shareAngles,
} from "./arc-path.js";

/** The numbers in a path, in order. */
const numbers = (path: string) => (path.match(/-?[\d.]+(?:e[-+]?\d+)?/g) ?? []).map(Number);

interface Piece {
  command: "M" | "L" | "A";
  x: number;
  y: number;
  radius: number;
}

/** What a path draws, piece by piece. An arc keeps its end and its radius. */
function pieces(path: string): Piece[] {
  return Array.from(path.matchAll(/([MLA])([^MLAZ]*)/g), ([, command, rest]) => {
    const all = numbers(rest as string);
    const [x, y] = all.slice(-2) as [number, number];
    return {
      command: command as Piece["command"],
      x,
      y,
      radius: command === "A" ? (all[0] as number) : 0,
    };
  });
}

/** How far a point is from the line through 0,0 at an angle. */
const fromSide = ({ x, y }: { x: number; y: number }, angle: number) => {
  const a = (angle * Math.PI) / 180;
  return Math.abs(x * Math.cos(a) + y * Math.sin(a));
};

const widths = (arcs: readonly Arc[]) => arcs.map(({ start, end }) => end - start);

/** The milliseconds of the fastest of five runs: the others also measure what else the machine does. */
function fastest(run: () => void): number {
  const times = Array.from({ length: 5 }, () => {
    const before = performance.now();
    run();
    return performance.now() - before;
  });
  return Math.min(...times);
}

describe("pointOnCircle", () => {
  it.each([
    [0, { x: 0, y: -10 }],
    [90, { x: 10, y: 0 }],
    [180, { x: 0, y: 10 }],
    [270, { x: -10, y: 0 }],
    [-90, { x: -10, y: 0 }],
    [360, { x: 0, y: -10 }],
    [45, { x: 7.071, y: -7.071 }],
  ])("goes clockwise from the top: %d degrees", (angle, point) => {
    expect(pointOnCircle(angle, 10)).toEqual(point);
  });
});

describe("arcPath", () => {
  const quarter = { start: 0, end: 90, inner: 30, outer: 50 };

  it("draws a piece of a ring, out along the rim and back along the hole", () => {
    expect(arcPath(quarter)).toBe("M0 -50A50 50 0 0 1 50 0L30 0A30 30 0 0 0 0 -30Z");
  });

  it("draws a slice of a disc with its point in the middle", () => {
    expect(arcPath({ ...quarter, inner: 0 })).toBe("M0 -50A50 50 0 0 1 50 0L0 0Z");
    expect(arcPath({ start: 0, end: 270, inner: 0, outer: 50 })).toMatch(/L0 0Z$/);
  });

  it("draws all the way round as two halves, since an arc from a point to itself is empty", () => {
    expect(arcPath({ start: 0, end: 360, inner: 0, outer: 50 })).toBe(
      "M0 -50A50 50 0 0 1 0 50A50 50 0 0 1 0 -50Z",
    );
    expect(arcPath({ start: 0, end: 360, inner: 30, outer: 50 })).toBe(
      "M0 -50A50 50 0 0 1 0 50A50 50 0 0 1 0 -50ZM0 -30A30 30 0 0 0 0 30A30 30 0 0 0 0 -30Z",
    );
  });

  it("knows a full turn in spite of float noise, a turn too many, a gap and corners", () => {
    const whole = arcPath({ start: 0, end: 360, inner: 30, outer: 50 });
    expect(arcPath({ start: 0, end: 359.9999999, inner: 30, outer: 50 })).toBe(whole);
    expect(arcPath({ start: -90, end: 700, inner: 30, outer: 50 })).toBe(whole);
    expect(arcPath({ start: 0, end: 360, inner: 30, outer: 50, gap: 4, corner: 4 })).toBe(whole);
  });

  it("keeps every arc on its circle, in spite of rounded ends", () => {
    // The centre that a browser works out, as in SVG's own notes. Near half a turn a thousandth moves it far.
    const centreOf = (from: Piece, { x, y, radius }: Piece, way: number) => {
      const half = Math.hypot(x - from.x, y - from.y) / 2;
      const off = (way * Math.sqrt(Math.max(0, radius ** 2 - half ** 2))) / (2 * half);
      return Math.hypot(
        (x + from.x) / 2 - off * (y - from.y),
        (y + from.y) / 2 + off * (x - from.x),
      );
    };
    for (let end = 91.3; end < 359.9; end += 4.43) {
      const all = pieces(arcPath({ start: 0.7, end, inner: 197.3, outer: 203.7, gap: 2 }));
      expect(all.length).toBeGreaterThan(3);
      all.forEach((piece, i) => {
        if (piece.command !== "A") return;
        const way = piece.radius > 200 ? 1 : -1;
        expect(centreOf(all[i - 1] as Piece, piece, way)).toBeLessThan(0.01);
      });
    }
  });

  it("draws the same whichever end comes first", () => {
    expect(arcPath({ start: 90, end: 0, inner: 50, outer: 30 })).toBe(arcPath(quarter));
  });

  it.each([40, 90, 180, 200, 300, 350])(
    "leaves a gap as wide at the hole as at the rim: a slice of %d degrees",
    (end) => {
      const path = arcPath({ start: 0, end, inner: 30, outer: 50, gap: 4 });
      const corners = pieces(path).filter(({ x, y }) => fromSide({ x, y }, 0) < 2.1 && y < 0);
      expect(corners).toHaveLength(2);
      for (const corner of corners) expect(fromSide(corner, 0)).toBeCloseTo(2, 2);
      const last = pieces(path).filter((p) => {
        const toEnd = pointOnCircle(end, 1);
        return fromSide(p, end) < 2.1 && p.x * toEnd.x + p.y * toEnd.y > 0;
      });
      expect(last).toHaveLength(2);
      for (const corner of last) expect(fromSide(corner, end)).toBeCloseTo(2, 2);
    },
  );

  it("moves the point of a disc's slice out until both sides keep the gap", () => {
    const tip = pieces(arcPath({ start: 0, end: 90, inner: 0, outer: 50, gap: 4 })).at(-1);
    expect(tip).toMatchObject({ command: "L", x: 2, y: -2 });
  });

  it("keeps the sides of a nearly whole disc near the middle", () => {
    // Drawn on until they cross, they would cut a notch far into the slice.
    const all = pieces(arcPath({ start: 0, end: 350, inner: 0, outer: 50, gap: 2 }));
    const middle = all.filter(({ x, y }) => Math.hypot(x, y) < 25);
    expect(middle.length).toBeGreaterThanOrEqual(2);
    for (const { x, y } of middle) expect(Math.hypot(x, y)).toBeCloseTo(1, 2);
  });

  it("shrinks the gap before a thin slice vanishes", () => {
    for (const end of [0.05, 0.5, 1, 2, 3]) {
      const [first, rim] = pieces(arcPath({ start: 0, end, inner: 30, outer: 50, gap: 2 })) as [
        Piece,
        Piece,
      ];
      const full = (end * Math.PI * 50) / 180;
      const drawn = Math.hypot(rim.x - first.x, rim.y - first.y);
      expect(drawn).toBeGreaterThan(full * 0.5);
      expect(drawn).toBeLessThan(full);
    }
  });

  it("rounds corners that touch the sides and the rim", () => {
    const path = arcPath({ ...quarter, corner: 4 });
    expect(pieces(path).filter(({ radius }) => radius === 4)).toHaveLength(4);
    // The rim's corner leaves the first side sqrt(46² - 4²) from the middle.
    expect(pieces(path)[0]).toMatchObject({ x: 0, y: -45.826 });
  });

  it("rounds the ends of a ring fully, inside the slice's own arc", () => {
    const all = pieces(arcPath({ ...quarter, corner: Number.POSITIVE_INFINITY }));
    expect(all.filter(({ radius }) => radius === 10)).toHaveLength(4);
    for (const { x, y } of all) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(0);
    }
  });

  it("never lets a corner exceed half the slice", () => {
    for (const end of [0.01, 0.3, 1, 3, 10, 20, 179, 180, 181, 359]) {
      for (const inner of [0, 1, 30, 49]) {
        for (const gap of [0, 1, 5]) {
          const path = arcPath({ start: 0, end, inner, outer: 50, gap, corner: 20 });
          expect(path).not.toMatch(/NaN|Infinity|undefined/);
          const small = pieces(path).filter(
            ({ command, radius }) => command === "A" && radius !== 50 && radius !== inner,
          );
          const half = Math.min((50 - inner) / 2, end < 180 ? (end * Math.PI * 50) / 360 : 25);
          for (const { radius } of small) expect(radius).toBeLessThanOrEqual(half + 0.001);
          // Every point stays in the slice.
          for (const { x, y } of pieces(path)) {
            const radius = Math.hypot(x, y);
            expect(radius).toBeLessThan(50.002);
            expect(radius).toBeGreaterThan(inner - 0.002);
            if (radius < 0.1 || end > 358) continue;
            const angle = (Math.atan2(x, -y) * 180) / Math.PI;
            const noise = 0.1 / radius;
            const from = (((angle + noise) % 360) + 360) % 360;
            expect(from).toBeLessThanOrEqual(end + 2 * noise);
          }
        }
      }
    }
  });

  it("draws nothing where there is nothing", () => {
    for (const shape of [
      { start: 20, end: 20 },
      { start: Number.NaN, end: 90 },
      { start: 0, end: Number.POSITIVE_INFINITY },
      { outer: 0, inner: 0 },
      { outer: -5, inner: -9 },
      { outer: Number.NaN },
      { inner: Number.NaN },
      { outer: Number.POSITIVE_INFINITY },
    ]) {
      expect(arcPath({ ...quarter, ...shape })).toBe("");
    }
  });

  it("takes a gap or a corner that isn't a length for none", () => {
    expect(arcPath({ ...quarter, gap: -3, corner: Number.NaN })).toBe(arcPath(quarter));
  });

  it("writes three decimals at most, so that server and browser agree", () => {
    const path = arcPath({
      start: 7,
      end: 131,
      inner: 31.234567,
      outer: 49.87654,
      gap: 1,
      corner: 2,
    });
    expect(path).not.toMatch(/\.\d{4}/);
  });

  it("draws 1,000 slices in a moment", () => {
    const time = fastest(() => {
      for (let i = 0; i < 1000; i++) {
        arcPath({ start: i / 50, end: i / 50 + 20, inner: 30, outer: 50, gap: 1, corner: 2 });
      }
    });
    // 4 ms measured. The limits leave room for a machine that does much else.
    expect(time).toBeLessThan(200);
  });
});

describe("sectorAt", () => {
  const ring: Sector[] = [
    { start: -90, end: 0, inner: 20, outer: 50 },
    { start: 0, end: 0, inner: 20, outer: 50 },
    { start: 0, end: 90, inner: 20, outer: 50 },
    { start: 300, end: 420, inner: 60, outer: 80 },
  ];

  it.each([
    [-20, -20, 0],
    [20, -20, 2],
    [0, -70, 3],
    [60, -35, 3],
  ])("finds the sector under %d, %d", (x, y, index) => {
    expect(sectorAt(x, y, ring)).toBe(index);
  });

  it("finds none in the hole, outside, between the rings and past the last", () => {
    for (const [x, y] of [
      [0, 0],
      [0, -55],
      [0, -90],
      [20, 25],
    ] as const) {
      expect(sectorAt(x, y, ring)).toBeNull();
    }
    expect(sectorAt(5, 5, [])).toBeNull();
    expect(sectorAt(Number.NaN, 5, ring)).toBeNull();
  });

  it("gives a border to the earlier one, and never to an empty stretch", () => {
    expect(sectorAt(0, -30, ring)).toBe(0);
    expect(sectorAt(0, -30, ring.slice(1))).toBe(1);
    expect(sectorAt(30, 0, ring)).toBe(2);
  });

  it("finds every point of a whole ring, wherever it starts", () => {
    const whole = [{ start: 33, end: 393, inner: 0, outer: 50 }];
    for (let angle = 0; angle < 360; angle++) {
      const { x, y } = pointOnCircle(angle, 40);
      expect(sectorAt(x, y, whole)).toBe(0);
    }
  });
});

describe("shareAngles", () => {
  it("spreads values over a full turn, clockwise from the top", () => {
    expect(shareAngles([1, 1, 2])).toEqual([
      { start: 0, end: 90 },
      { start: 90, end: 180 },
      { start: 180, end: 360 },
    ]);
  });

  it("spreads them over a part of it, in either direction", () => {
    expect(shareAngles([1, 3], { from: -90, to: 90 })).toEqual([
      { start: -90, end: -45 },
      { start: -45, end: 90 },
    ]);
    expect(shareAngles([1, 3], { from: 360, to: 0 })).toEqual([
      { start: 360, end: 270 },
      { start: 270, end: 0 },
    ]);
  });

  it("ends exactly where it is told to, whatever the angles", () => {
    for (const [from, to] of [
      [-100.1, 33.3],
      [0.1, 0.7],
      [77.7, -212.9],
    ] as const) {
      const arcs = shareAngles([3, 1, 0.7, 0], { from, to, least: 0.01 });
      expect(arcs[0]?.start).toBe(from);
      expect(arcs[2]?.end).toBe(to);
      expect(arcs[3]).toEqual({ start: to, end: to });
    }
  });

  it("gives one value all of it, and no value nothing", () => {
    expect(shareAngles([7])).toEqual([{ start: 0, end: 360 }]);
    expect(shareAngles([])).toEqual([]);
    expect(shareAngles([0, 0])).toEqual([
      { start: 0, end: 0 },
      { start: 0, end: 0 },
    ]);
  });

  it("keeps an empty stretch in place for zero, null, NaN, Infinity and what is negative", () => {
    const odd = [null, 1, 0, Number.NaN, -5, 1, Number.POSITIVE_INFINITY];
    expect(widths(shareAngles(odd))).toEqual([0, 180, 0, 0, 0, 180, 0]);
    expect(shareAngles(odd).at(-1)).toEqual({ start: 360, end: 360 });
  });

  it("gives small ones the least, takes it from the larger ones, and still adds up", () => {
    const arcs = shareAngles([1000, 1, 500, 1], { least: 2 });
    const [first, second, third, fourth] = widths(arcs) as [number, number, number, number];
    expect(second).toBeCloseTo(2, 9);
    expect(fourth).toBeCloseTo(2, 9);
    expect(first / third).toBeCloseTo(2, 9);
    expect(arcs.at(-1)?.end).toBe(360);
  });

  it("raises one that only falls short once others were raised", () => {
    // 3 of 303 is 3.56 degrees, over the least of 3.5 until the hundred ones took theirs.
    const values = [200, 3, ...Array.from({ length: 100 }, () => 1)];
    const arcs = widths(shareAngles(values, { least: 3 }));
    expect(Math.min(...arcs)).toBeGreaterThan(3 - 1e-9);
    expect(arcs.reduce((sum, angle) => sum + angle, 0)).toBeCloseTo(360, 6);
  });

  it("gives all the same when the least is more than there is", () => {
    for (const angle of widths(shareAngles([1, 5, 9, 1000], { least: 100 }))) {
      expect(angle).toBeCloseTo(90, 9);
    }
  });

  it("holds for huge and for tiny numbers", () => {
    expect(widths(shareAngles([1.7e308, 1.7e308]))).toEqual([180, 180]);
    expect(widths(shareAngles([5e-324, 5e-324]))).toEqual([180, 180]);
    expect(widths(shareAngles([1e-300, 1e300], { least: 1 }))).toEqual([1, 359]);
  });

  it("spreads 10,000 values in a moment, without a gap", () => {
    const values = Array.from({ length: 10_000 }, (_, i) => (i * 7919) % 1000);
    // 3 ms measured.
    expect(fastest(() => shareAngles(values, { least: 0.01 }))).toBeLessThan(300);
    const arcs = shareAngles(values, { least: 0.01 });
    expect(arcs[0]?.start).toBe(0);
    expect(arcs.at(-1)?.end).toBe(360);
    for (let i = 1; i < arcs.length; i++) expect(arcs[i]?.start).toBe(arcs[i - 1]?.end);
  });
});
