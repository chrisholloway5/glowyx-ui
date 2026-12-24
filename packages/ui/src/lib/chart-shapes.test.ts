import { describe, expect, expectTypeOf, it } from "vitest";
import {
  areaPolygon,
  bandPath,
  type ChartCurve,
  curvePath,
  type Layer,
  layerPaths,
  layerPolygons,
  type StackOffset,
  type StackSpan,
  smoothEdges,
  stackValues,
  stepPath,
} from "./chart-shapes.js";
import { linePath, type Point } from "./chart-utils.js";

/** A small seeded generator, so the random rows are the same on every run. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const offsets: StackOffset[] = ["none", "percent", "sign", "center", "wiggle"];
const curves: ChartCurve[] = ["smooth", "level", "linear", "step", "step-before", "step-middle"];
const spans = (...ends: [number, number][]): StackSpan[] =>
  ends.map(([from, to]) => ({ from, to }));
const best = (run: () => void) =>
  Math.min(
    ...Array.from({ length: 5 }, () => {
      const start = performance.now();
      run();
      return performance.now() - start;
    }),
  );

describe("a level curve", () => {
  it("leaves and reaches each value without a slope, in a line and in a ribbon", () => {
    const points = [
      { x: 0, y: 10 },
      { x: 50, y: 20 },
      { x: 100, y: 30 },
    ];
    const line = "M0 10C25 10 25 20 50 20C75 20 75 30 100 30";
    expect(curvePath(points, "level")).toBe(line);
    const lower = points.map(({ x, y }) => ({ x, y: y + 5 }));
    expect(bandPath(points, lower, "level")).toBe(
      `${line}L100 35C75 35 75 25 50 25C25 25 25 15 0 15Z`,
    );
    expect(curvePath([], "level")).toBe("");
  });
});

describe("stackValues", () => {
  it("lays each series on the one before", () => {
    expect(
      stackValues([
        [1, 2],
        [3, 4],
      ]),
    ).toEqual([spans([0, 1], [0, 2]), spans([1, 4], [2, 6])]);
  });

  it.each(offsets)("gives nothing for nothing, and no NaN for a column of zeros (%s)", (offset) => {
    expect(stackValues([], { offset })).toEqual([]);
    expect(stackValues([[], []], { offset })).toEqual([[], []]);
    expect(stackValues([[0], [0]], { offset })).toEqual([spans([0, 0]), spans([0, 0])]);
    expect(stackValues([[null], [null]], { offset })).toEqual([spans([0, 0]), spans([0, 0])]);
  });

  it.each(offsets)(
    "gives a missing value no height and leaves the rest in place (%s)",
    (offset) => {
      const missing = stackValues(
        [
          [4, 4, 4],
          [3, null, Number.NaN],
          [2, 2, 2],
        ],
        { offset },
      );
      const zero = stackValues(
        [
          [4, 4, 4],
          [3, 0, 0],
          [2, 2, 2],
        ],
        { offset },
      );
      expect(missing).toEqual(zero);
      for (const row of [1, 2]) {
        const { from, to } = (missing[1] as StackSpan[])[row] as StackSpan;
        expect(from).toBe(to);
        expect(from).toBe(missing[0]?.[row]?.to);
        expect(missing[2]?.[row]?.from).toBe(to);
      }
    },
  );

  it("fills up lists of different lengths", () => {
    expect(stackValues([[1], [1, 2]])).toEqual([spans([0, 1], [0, 0]), spans([1, 2], [0, 2])]);
  });

  it("ends a percent stack at exactly 100, and counts a negative value as 0", () => {
    const random = seeded(3);
    const values = Array.from({ length: 7 }, () =>
      Array.from({ length: 500 }, () => random() * 10 ** Math.floor(random() * 12 - 6)),
    );
    const stacked = stackValues(values, { offset: "percent" });
    for (let row = 0; row < 500; row++) expect(stacked[6]?.[row]?.to).toBe(100);
    expect(stackValues([[1], [-5], [3]], { offset: "percent" })).toEqual([
      spans([0, 25]),
      spans([25, 25]),
      spans([25, 100]),
    ]);
  });

  it("stacks positives and negatives away from zero", () => {
    expect(
      stackValues(
        [
          [2, -1],
          [-3, -2],
          [4, 5],
        ],
        { offset: "sign" },
      ),
    ).toEqual([spans([0, 2], [0, -1]), spans([0, -3], [-1, -3]), spans([2, 6], [0, 5])]);
  });

  it("closes a series below zero there, not above", () => {
    expect(
      stackValues(
        [
          [4, 4],
          [-3, null],
        ],
        { offset: "sign" },
      )[1],
    ).toEqual(spans([0, -3], [0, 0]));
  });

  it("centres each column on zero", () => {
    const stacked = stackValues(
      [
        [2, 6],
        [4, 2],
      ],
      { offset: "center" },
    );
    expect(stacked).toEqual([spans([-3, -1], [-4, 2]), spans([-1, 3], [2, 4])]);
  });

  it("keeps the layers of a wiggle level: one that swells moves half to each side", () => {
    const [layer] = stackValues([[2, 4, 2]], { offset: "wiggle" });
    expect(layer).toEqual(spans([-1, 1], [-2, 2], [-1, 1]));
    const steady = stackValues(
      [
        [5, 5, 5],
        [1, 9, 1],
        [5, 5, 5],
      ],
      { offset: "wiggle" },
    );
    const moved = (offset: StackOffset) => {
      const stacked = stackValues(
        [
          [5, 5, 5],
          [1, 9, 1],
          [5, 5, 5],
        ],
        { offset },
      );
      const all = [0, 2].map((s) => stacked[s] as StackSpan[]);
      return all.reduce((sum, l) => sum + Math.abs((l[1]?.from ?? 0) - (l[0]?.from ?? 0)), 0);
    };
    expect(steady[1]?.[1]).toEqual({ from: -0.5 - 4 + 0, to: 4.5 });
    expect(moved("wiggle")).toBeLessThanOrEqual(moved("none"));
  });

  it("orders by size, or with the early series in the middle, and answers in the given order", () => {
    const values = [
      [1, 1],
      [5, 5],
      [3, 3],
    ];
    expect(stackValues(values, { order: "largest-first" })).toEqual([
      spans([8, 9], [8, 9]),
      spans([0, 5], [0, 5]),
      spans([5, 8], [5, 8]),
    ]);
    // The third series is there from the start, the others join later: one above it, one below.
    const joined = stackValues(
      [
        [0, 0, 2],
        [0, 9, 9],
        [2, 2, 2],
      ],
      { order: "inside-out" },
    );
    expect(joined.map((layer) => layer[2]?.from)).toEqual([0, 4, 2]);
  });

  it("keeps the order given for equal sizes", () => {
    expect(stackValues([[1], [1], [1]], { order: "largest-first" })).toEqual(
      stackValues([[1], [1], [1]]),
    );
  });

  it.each(offsets)("holds huge and tiny numbers (%s)", (offset) => {
    for (const size of [1e308, 5e-324, 1e-300]) {
      const stacked = stackValues(
        [
          [size, size],
          [size, 0],
          [size, size],
        ],
        { offset },
      ).flat();
      for (const { from, to } of stacked) {
        expect(Number.isFinite(from) && Number.isFinite(to)).toBe(true);
        expect(to).toBeGreaterThanOrEqual(from);
      }
    }
  });

  it("stacks 12 series of 1,000 rows in a few milliseconds", () => {
    const random = seeded(5);
    const values = Array.from({ length: 12 }, () => Array.from({ length: 1000 }, random));
    for (const offset of offsets) {
      expect(best(() => stackValues(values, { offset, order: "inside-out" }))).toBeLessThan(50);
    }
  });

  it("knows no other offset", () => {
    // @ts-expect-error "percent", not "percentage"
    const wrong = () => stackValues([[1]], { offset: "percentage" });
    expect(wrong).toBeTypeOf("function");
  });
});

const zigzag: Point[] = [
  { x: 0, y: 50 },
  { x: 50, y: 20 },
  { x: 100, y: 60 },
];

describe("curvePath and stepPath", () => {
  it("draws the same lines as linePath", () => {
    expect(curvePath(zigzag, "smooth")).toBe(linePath(zigzag, "smooth"));
    expect(curvePath(zigzag, "linear")).toBe(linePath(zigzag, "linear"));
  });

  it("holds a value until the next one, takes the next at once, or changes halfway", () => {
    expect(curvePath(zigzag, "step")).toBe("M0 50L50 50L50 20L100 20L100 60");
    expect(curvePath(zigzag, "step-before")).toBe("M0 50L0 20L50 20L50 60L100 60");
    expect(curvePath(zigzag, "step-middle")).toBe("M0 50L25 50L25 20L75 20L75 60L100 60");
    expect(stepPath(zigzag)).toBe(curvePath(zigzag, "step"));
    expect(stepPath(zigzag, "step-middle")).toBe(curvePath(zigzag, "step-middle"));
    expectTypeOf(stepPath).parameter(1).not.toEqualTypeOf<ChartCurve>();
  });

  it.each(curves)("draws nothing for no point, and a bare move for one (%s)", (curve) => {
    expect(curvePath([], curve)).toBe("");
    expect(curvePath([{ x: 5, y: 6 }], curve)).toBe("M5 6");
    expect(curvePath([{ x: Number.NaN, y: 1 }], curve)).toBe("");
  });

  it.each(curves)("leaves out a point that has no place (%s)", (curve) => {
    const broken = [zigzag[0], { x: 25, y: Number.NaN }, ...zigzag.slice(1)] as Point[];
    expect(curvePath(broken, curve)).toBe(curvePath(zigzag, curve));
  });

  it("rounds to three decimals", () => {
    expect(curvePath([{ x: 100 / 3, y: 0.1 + 0.2 }], "linear")).toBe("M33.333 0.3");
  });
});

/** The corners and curves of a closed band, as numbers. */
const numbers = (path: string) => path.match(/-?[\d.]+(?:e-?\d+)?/g)?.map(Number) ?? [];

/** Where a cubic from bandPath stands, at 21 places along each of its pieces. */
function trace(path: string): Point[] {
  const points: Point[] = [];
  let from: Point = { x: 0, y: 0 };
  for (const [, command, rest] of path.matchAll(/([MLC])([^MLCZ]*)/g)) {
    const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0] = numbers(rest ?? "");
    if (command !== "C") {
      from = { x: a, y: b };
      points.push(from);
      continue;
    }
    for (let i = 1; i <= 20; i++) {
      const t = i / 20;
      const u = 1 - t;
      const mix = (p0: number, p1: number, p2: number, p3: number) =>
        u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
      points.push({ x: mix(from.x, a, c, e), y: mix(from.y, b, d, f) });
    }
    from = { x: e, y: f };
  }
  return points;
}

describe("bandPath", () => {
  const lower = zigzag.map(({ x, y }) => ({ x, y: y + 10 }));

  it("goes along the upper line, back along the lower one and closes", () => {
    expect(bandPath(zigzag, lower, "linear")).toBe("M0 50L50 20L100 60L100 70L50 30L0 60Z");
    expect(bandPath(zigzag, lower, "step")).toBe(
      "M0 50L50 50L50 20L100 20L100 60L100 70L100 30L50 30L50 60L0 60Z",
    );
    const smooth = bandPath(zigzag, lower, "smooth");
    expect(smooth.startsWith(linePath(zigzag, "smooth"))).toBe(true);
    expect(smooth).toMatch(/L100 70C.*C.* 0 60Z$/);
  });

  it.each(curves)("draws nothing when an edge is missing (%s)", (curve) => {
    expect(bandPath([], lower, curve)).toBe("");
    expect(bandPath(zigzag, [], curve)).toBe("");
    expect(bandPath([], [], curve)).toBe("");
  });

  it("takes a lower edge with points of its own", () => {
    const base = [
      { x: 0, y: 100 },
      { x: 100, y: 100 },
    ];
    expect(bandPath(zigzag, base, "linear")).toBe("M0 50L50 20L100 60L100 100L0 100Z");
    expect(bandPath(zigzag, base, "smooth")).toMatch(/L100 100C66.667 100 33.333 100 0 100Z$/);
  });

  it("never lets smooth edges cross where the values don't", () => {
    const random = seeded(17);
    let wouldCross = 0;
    for (let run = 0; run < 100; run++) {
      const count = 3 + Math.floor(random() * 8);
      const upper: Point[] = [];
      const under: Point[] = [];
      for (let i = 0; i < count; i++) {
        const y = random() * 90;
        const thickness = random() < 0.3 ? 0 : random() * 3;
        upper.push({ x: i * 10, y });
        under.push({ x: i * 10, y: y + thickness });
      }
      const steps = (count - 1) * 20 + 1;
      const gaps = (path: string) => {
        const line = trace(path);
        const pairs = line
          .slice(0, steps)
          .map((point, i) => [point, line[line.length - 1 - i] as Point] as const);
        expect(Math.max(...pairs.map(([a, b]) => Math.abs(a.x - b.x)))).toBeLessThan(0.01);
        return pairs.map(([a, b]) => b.y - a.y);
      };
      expect(Math.min(...gaps(bandPath(upper, under, "smooth")))).toBeGreaterThan(-0.002);
      const alone = `${linePath(upper, "smooth")}${linePath(under, "smooth")}`;
      const top = trace(alone).slice(0, steps);
      const bottom = trace(alone).slice(steps);
      if (top.some((point, i) => (bottom[i] as Point).y < point.y - 0.01)) wouldCross++;
    }
    // Drawn each by itself they do cross, so the check above has something to find.
    expect(wouldCross).toBeGreaterThan(5);
  });

  it("lets edges cross where their values do", () => {
    const a = [
      { x: 0, y: 0 },
      { x: 100, y: 100 },
    ];
    const b = [
      { x: 0, y: 100 },
      { x: 100, y: 0 },
    ];
    expect(bandPath(a, b, "smooth")).toBe(
      "M0 0C33.333 33.333 66.667 66.667 100 100L100 0C66.667 33.333 33.333 66.667 0 100Z",
    );
  });
});

/** The layers of random stacks, as a chart places them. */
function randomLayers(random: () => number, count: number, rows: number, offset: StackOffset) {
  const values = Array.from({ length: count }, (_, s) =>
    Array.from({ length: rows }, () => {
      const value = random() < 0.25 ? 0 : random() ** 2 * (random() < 0.2 ? 10 : 1);
      return offset === "sign" && s % 2 ? -value : value;
    }),
  );
  const stacked = stackValues(values, { offset });
  const ends = stacked.flat().flatMap(({ from, to }) => [from, to]);
  const low = Math.min(...ends);
  const size = Math.max(...ends) - low || 1;
  const edge = (layer: StackSpan[], end: "from" | "to") =>
    layer.map((span, i) => ({
      x: (i / (rows - 1)) * 100,
      y: 100 - ((span[end] - low) / size) * 100,
    }));
  return stacked.map((layer): Layer => ({ upper: edge(layer, "to"), lower: edge(layer, "from") }));
}

describe("layerPaths", () => {
  it("draws one layer as bandPath does, with its two edges", () => {
    const lower = zigzag.map(({ x, y }) => ({ x, y: y + 10 }));
    for (const curve of curves) {
      const [layer] = layerPaths([{ upper: zigzag, lower }], curve);
      expect(layer?.band).toBe(bandPath(zigzag, lower, curve));
      expect(layer?.upper).toBe(curvePath(zigzag, curve));
      expect(layer?.lower).toBe(curvePath(lower, curve));
      expect(layerPaths([{ upper: [], lower }], curve)).toEqual([
        { band: "", upper: "", lower: curvePath(lower, curve) },
      ]);
    }
    expect(layerPaths([], "smooth")).toEqual([]);
  });

  it("leaves nothing open between the layers of a smooth stack", () => {
    const random = seeded(31);
    let parted = 0;
    for (let run = 0; run < 60; run++) {
      const layers = randomLayers(random, 5, 8, run % 2 ? "center" : "none");
      const paths = layerPaths(layers, "smooth");
      paths.forEach(({ band, upper }, s) => {
        expect(band.startsWith(upper)).toBe(true);
        if (s === 0) return;
        expect(paths[s]?.lower).toBe(paths[s - 1]?.upper);
      });
      const alone = layers.map(({ upper, lower }) => trace(bandPath(upper, lower, "smooth")));
      const steps = 7 * 20 + 1;
      alone.slice(1).forEach((line, s) => {
        const under = line.slice(steps).reverse();
        const over = alone[s]?.slice(0, steps) ?? [];
        if (under.some((point, i) => Math.abs(point.y - (over[i]?.y ?? 0)) > 0.5)) parted++;
      });
    }
    // Drawn one by one they part, so the check above has something to find.
    expect(parted).toBeGreaterThan(5);
  });
});

describe("smoothEdges", () => {
  it("keeps every pair of lines in the order of their values, and none overshoots", () => {
    const random = seeded(37);
    for (let run = 0; run < 100; run++) {
      const edges = randomLayers(random, 6, 7, offsets[run % 5] as StackOffset).flatMap(
        ({ upper, lower }) => [upper, lower],
      );
      const smooth = smoothEdges(edges);
      for (let i = 0; i < 6; i++) {
        const here = smooth.map((line) => line[i] as (typeof smooth)[number][number]);
        for (const a of here) {
          for (const { y } of [a.c1, a.c2]) {
            expect(y).toBeGreaterThanOrEqual(Math.min(a.from.y, a.to.y) - 1e-9);
            expect(y).toBeLessThanOrEqual(Math.max(a.from.y, a.to.y) + 1e-9);
          }
          for (const b of here) {
            const same = a.from.y === b.from.y && a.to.y === b.to.y;
            if (same) expect([a.c1.y, a.c2.y]).toEqual([b.c1.y, b.c2.y]);
            else if (a.from.y <= b.from.y && a.to.y <= b.to.y) {
              expect(a.c1.y).toBeLessThanOrEqual(b.c1.y);
              expect(a.c2.y).toBeLessThanOrEqual(b.c2.y);
            }
          }
        }
      }
    }
  });

  it("leaves lines alone whose points stand elsewhere, and changes nothing it was given", () => {
    const other = zigzag.map(({ x, y }) => Object.freeze({ x: x / 2, y }));
    const own = smoothEdges([zigzag]);
    expect(smoothEdges([zigzag, other, []])).toEqual([...own, ...smoothEdges([other]), []]);
  });
});

describe("layerPolygons", () => {
  it.each(curves)("cuts neighbours along the same corners, also when thinned (%s)", (curve) => {
    const random = seeded(41);
    for (const rows of [2, 40, 1_000]) {
      const polygons = layerPolygons(randomLayers(random, 6, rows, "none"), curve);
      const corners = polygons.map((polygon) => polygon.slice(8, -1).split(","));
      corners.forEach((all, s) => {
        expect(all.length).toBeLessThanOrEqual(400);
        if (s === 0) return;
        const below = corners[s - 1] ?? [];
        expect(all.slice(all.length / 2).reverse()).toEqual(below.slice(0, below.length / 2));
      });
    }
  });
});

describe("areaPolygon", () => {
  const base = zigzag.map(({ x }) => ({ x, y: 100 }));
  const corners = (polygon: string) => polygon.split(",").length;

  it("writes both edges in percent", () => {
    expect(areaPolygon(zigzag, base, "linear")).toBe(
      "polygon(0% 50%,50% 20%,100% 60%,100% 100%,50% 100%,0% 100%)",
    );
  });

  it("cuts everything away when there is nothing to show, where no clip would show the whole box", () => {
    for (const curve of curves) {
      expect(areaPolygon([], base, curve)).toBe("polygon(0 0,0 0,0 0)");
      expect(areaPolygon(zigzag, [], curve)).toBe("polygon(0 0,0 0,0 0)");
    }
  });

  it("follows a smooth line closely", () => {
    const drawn = trace(linePath(zigzag, "smooth"));
    const cut = numbers(areaPolygon(zigzag, base, "smooth"));
    for (let i = 0; i < cut.length / 2; i += 2) {
      const [x = 0, y = 0] = [cut[i], cut[i + 1]];
      const near = Math.min(...drawn.map((point) => Math.hypot(point.x - x, point.y - y)));
      expect(near).toBeLessThan(2);
    }
  });

  it.each(curves)(
    "stays within 400 corners and keeps the highest and lowest value (%s)",
    (curve) => {
      const random = seeded(23);
      for (const count of [2, 30, 100, 101, 199, 200, 201, 5000]) {
        const upper = Array.from({ length: count }, (_, i) => ({
          x: (i / (count - 1)) * 100,
          y: 30 + random() * 30,
        }));
        upper[Math.floor(count / 2)] = { x: (Math.floor(count / 2) / (count - 1)) * 100, y: 1 };
        const lower = upper.map(({ x, y }) => ({ x, y: y + 20 + random() }));
        lower[Math.floor(count / 3)] = { x: (Math.floor(count / 3) / (count - 1)) * 100, y: 99 };
        const polygon = areaPolygon(upper, lower, curve);
        expect(corners(polygon), `${count} rows`).toBeLessThanOrEqual(400);
        expect(polygon).toContain(" 1%");
        expect(polygon).toContain(" 99%");
        expect(polygon).not.toMatch(/NaN|Infinity/);
      }
    },
  );
});
