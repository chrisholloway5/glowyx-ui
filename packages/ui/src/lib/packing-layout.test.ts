import { afterEach, describe, expect, it, vi } from "vitest";
import { type HierarchyNode, type HierarchyRecord, hierarchy } from "./hierarchy-data.js";
import {
  type Circle,
  type PackHierarchyOptions,
  packCircles,
  packHierarchy,
  smallestCircle,
} from "./packing-layout.js";

/** A small seeded generator, so the random circles are the same on every run. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const apart = (a: Circle, b: Circle) => Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;

/** The least space between any two that have a size. Below 0, they overlap. */
function closest(circles: readonly Circle[]): number {
  const drawn = circles.filter(({ r }) => r > 0);
  let least = Number.POSITIVE_INFINITY;
  drawn.forEach((a, i) => {
    for (const b of drawn.slice(i + 1)) least = Math.min(least, apart(a, b));
  });
  return least;
}

const reach = (circles: readonly Circle[], x: number, y: number) =>
  Math.max(...circles.map((c) => Math.hypot(c.x - x, c.y - y) + c.r));

/** Time for the tries on a machine that is busy with other things. */
const SLOW = 30_000;

/** Whether a run takes less than `limit` ms. Others use the machine too, so it may try again. */
function under(limit: number, run: () => unknown): boolean {
  for (let i = 0; i < 40; i++) {
    const start = performance.now();
    run();
    if (performance.now() - start < limit) return true;
  }
  return false;
}

afterEach(() => vi.restoreAllMocks());

describe("smallestCircle", () => {
  /** The radius by brute force: the reach from a point is a bowl, so thirds find its bottom. */
  function searched(circles: readonly Circle[]): number {
    const bottom = (of: (at: number) => number) => {
      let low = -200;
      let high = 200;
      for (let i = 0; i < 50; i++) {
        const third = (high - low) / 3;
        if (of(low + third) < of(high - third)) high -= third;
        else low += third;
      }
      return of(low);
    };
    return bottom((x) => bottom((y) => reach(circles, x, y)));
  }

  it("finds the smallest there is around random circles", () => {
    const random = seeded(3);
    for (let round = 0; round < 12; round++) {
      const circles = Array.from({ length: 2 + (round % 12) }, () => ({
        x: random() * 100 - 50,
        y: random() * 100 - 50,
        r: random() * 20,
      }));
      const { x, y, r } = smallestCircle(circles);
      expect(reach(circles, x, y)).toBeCloseTo(r, 9);
      expect(r).toBeCloseTo(searched(circles), 5);
    }
  });

  it("takes none, one, one inside another, equal ones, points and a line", () => {
    expect(smallestCircle([])).toEqual({ x: 0, y: 0, r: 0 });
    expect(smallestCircle([{ x: 3, y: 4, r: 0 }])).toEqual({ x: 3, y: 4, r: 0 });
    const one = { x: 3, y: 4, r: 5 };
    for (const circles of [[one], [one, one, one], [{ x: 4, y: 4, r: 1 }, one]]) {
      const { x, y, r } = smallestCircle(circles);
      expect([x, y, r].map((n) => Math.round(n * 1e9) / 1e9)).toEqual([3, 4, 5]);
    }
    const line = Array.from({ length: 9 }, (_, i) => ({ x: i * 2, y: i * 2, r: 1 }));
    expect(smallestCircle(line)).toMatchObject({ x: 8, y: 8 });
    expect(smallestCircle(line).r).toBeCloseTo(Math.hypot(8, 8) + 1, 9);
  });

  it("works far from 0 and in any size", () => {
    for (const unit of [1e-150, 1e150]) {
      const { x, r } = smallestCircle([
        { x: 0, y: 0, r: unit },
        { x: 4 * unit, y: 0, r: unit },
      ]);
      expect(x / unit).toBeCloseTo(2, 9);
      expect(r / unit).toBeCloseTo(3, 9);
    }
    const far = smallestCircle([
      { x: 1e6, y: 1e6, r: 1 },
      { x: 1e6 + 2, y: 1e6, r: 1 },
    ]);
    expect(far.r).toBeCloseTo(2, 6);
  });
});

describe("packCircles", () => {
  const random = seeded(11);
  const crowds: [string, number[]][] = [
    ["equal", new Array(200).fill(10)],
    ["mixed", Array.from({ length: 300 }, () => 1 + random() * 30)],
    ["steep", Array.from({ length: 300 }, (_, i) => 100 / (i + 1))],
    ["one large", [500, ...new Array(200).fill(1)]],
    ["two", [3, 1]],
    ["three", [3, 1, 2]],
  ];

  it.each(crowds)("places %s circles without overlaps, and close together", (_, radii) => {
    const circles = packCircles(radii);
    const largest = Math.max(...radii);
    expect(circles.map(({ r }) => r)).toEqual(radii);
    expect(closest(circles)).toBeGreaterThan(-1e-6 * largest);
    if (radii.length < 3) return;
    const filled = radii.reduce((sum, r) => sum + r * r, 0) / reach(circles, 0, 0) ** 2;
    expect(filled).toBeGreaterThan(0.55);
  });

  it("stands around 0, 0 with the largest near the middle", () => {
    const radii = [2, 9, 1, 3, 2, 4, 1, 2, 3];
    const circles = packCircles(radii);
    const around = smallestCircle(circles);
    expect(around.x).toBeCloseTo(0, 6);
    expect(around.y).toBeCloseTo(0, 6);
    const fromMiddle = circles.map(({ x, y }) => Math.hypot(x, y));
    expect(fromMiddle.indexOf(Math.min(...fromMiddle))).toBe(1);
  });

  it("keeps the gap between neighbours", () => {
    const circles = packCircles([5, 4, 3, 2, 1, 1, 1], { gap: 2 });
    expect(closest(circles)).toBeCloseTo(2, 5);
  });

  it("grows as wide as it is asked to", () => {
    const radii = new Array(400).fill(1);
    const shape = (aspect: number) => {
      const circles = packCircles(radii, { aspect });
      expect(closest(circles)).toBeGreaterThan(-1e-6);
      const span = (of: (c: Circle) => number) =>
        Math.max(...circles.map(of)) - Math.min(...circles.map(of)) + 2;
      return span(({ x }) => x) / span(({ y }) => y);
    };
    expect(shape(1)).toBeCloseTo(1, 0);
    expect(shape(2.5)).toBeGreaterThan(2);
    expect(shape(2.5)).toBeLessThan(3);
  });

  it("takes nothing, one, and radii that aren't any", () => {
    expect(packCircles([])).toEqual([]);
    expect(packCircles([4])).toEqual([{ x: 0, y: 0, r: 4 }]);
    const none = { x: 0, y: 0, r: 0 };
    expect(packCircles([0, -1, Number.NaN, Number.POSITIVE_INFINITY])).toEqual(
      new Array(4).fill(none),
    );
    const circles = packCircles([0, 2, Number.NaN, 2]);
    expect([circles[0], circles[2]]).toEqual([none, none]);
    expect(closest(circles)).toBeCloseTo(0, 9);
  });

  it("holds with huge, tiny and very different radii", () => {
    for (const unit of [1e-300, 1e300]) {
      const circles = packCircles([3, 2, 2, 1, 1].map((r) => r * unit));
      const small = circles.map(({ x, y, r }) => ({ x: x / unit, y: y / unit, r: r / unit }));
      expect(closest(small)).toBeGreaterThan(-1e-6);
    }
    const specks = packCircles([1, 1, ...new Array(50).fill(1e-200), ...new Array(50).fill(1e-9)]);
    for (const { x, y } of specks) expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
  });

  it("gives the same places each time, without chance or functions that engines round differently", () => {
    for (const name of ["random", "hypot", "sin", "cos", "atan2", "pow", "cbrt"] as const) {
      vi.spyOn(Math, name).mockImplementation(() => {
        throw new Error(`Math.${name} was used`);
      });
    }
    const radii = Array.from({ length: 100 }, (_, i) => 1 + (i % 7));
    expect(packCircles(radii)).toEqual(packCircles(radii));
    // To the last digit, on any machine.
    const last = packCircles([5, 4, 3, 2, 1])[4];
    expect(last).toMatchInlineSnapshot(`
      {
        "r": 1,
        "x": -1.6516962177217451,
        "y": -5.632904348579651,
      }
    `);
  });

  it(
    "places 1,000 circles under 30 ms, and 5,000 under 150 ms",
    () => {
      const radii = Array.from({ length: 5_000 }, (_, i) => 1 + ((i * 37) % 23));
      expect(under(30, () => packCircles(radii.slice(0, 1_000)))).toBe(true);
      expect(under(150, () => packCircles(radii))).toBe(true);
    },
    SLOW,
  );
});

describe("packHierarchy", () => {
  const leaf = (name: string, value: number): HierarchyNode => ({ name, value });
  const branch = (name: string, ...children: HierarchyNode[]): HierarchyNode => ({
    name,
    children,
  });
  const flat = (...values: number[]) =>
    branch("All", ...values.map((value, i) => leaf(`n${i}`, value)));
  const shop = branch(
    "Shop",
    branch("Fruit", leaf("Apples", 320), leaf("Pears", 80), leaf("Figs", 20)),
    branch("Bread", leaf("Rye", 200), leaf("White", 100)),
    leaf("Milk", 150),
  );
  function circlesOf(root: HierarchyNode, options: Partial<PackHierarchyOptions> = {}) {
    const [first] = hierarchy(root) as [HierarchyRecord];
    return packHierarchy(first, { size: 400, ...options });
  }

  it("puts circles inside circles, without overlaps", () => {
    const circles = circlesOf(shop, { gap: 4 });
    expect(circles.map(({ id, level, open }) => [id, level, open])).toEqual([
      ["/", 0, true],
      ["/Fruit", 1, true],
      ["/Fruit/Apples", 2, false],
      ["/Fruit/Pears", 2, false],
      ["/Fruit/Figs", 2, false],
      ["/Bread", 1, true],
      ["/Bread/Rye", 2, false],
      ["/Bread/White", 2, false],
      ["/Milk", 1, false],
    ]);
    expect(circles[0]).toMatchObject({ x: 200, y: 200, r: 200 });
    for (const parent of circles) {
      const inside = circles.filter(({ node }) => node?.parent && node.parent === parent.node);
      if (inside.length === 0) continue;
      const space = Math.min(closest(inside), parent.r - reach(inside, parent.x, parent.y));
      expect(space).toBeGreaterThan(3);
      expect(space).toBeLessThanOrEqual(4 + 1e-6);
    }
  });

  it("gives areas that follow the values, across branches", () => {
    const leaves = circlesOf(shop, { gap: 3 }).filter(({ open }) => !open);
    const each = leaves.map(({ r, value }) => (r * r) / value);
    for (const one of each) expect(one).toBeCloseTo(each[0] as number, 9);
  });

  it("stops at the levels asked for", () => {
    expect(circlesOf(shop, { levels: 1 }).map(({ id }) => id)).toEqual([
      "/",
      "/Fruit",
      "/Bread",
      "/Milk",
    ]);
    expect(circlesOf(shop, { levels: 0 })).toMatchObject([{ r: 200, open: false }]);
  });

  it("merges the circles of a branch that are too small, and keeps their sum", () => {
    const crumbs = branch(
      "All",
      leaf("big", 1_000),
      branch("mixed", leaf("a", 500), ...Array.from({ length: 30 }, (_, i) => leaf(`c${i}`, 0.1))),
      branch("dust", leaf("x", 200), leaf("y", 200)),
    );
    const circles = circlesOf(crumbs, { least: 6 });
    const rest = circles.find(({ node }) => !node);
    expect(rest?.id).toBe("/mixed//rest");
    expect(rest?.merged).toHaveLength(30);
    expect(rest?.parent?.name).toBe("mixed");
    expect(rest?.value).toBeCloseTo(3, 9);
    expect(circles).toHaveLength(8);
  });

  it("has one merged circle in a branch, also where merging makes others too small", () => {
    for (const [values, options] of [
      [[184, 9, 121, 20, 10, 6, 19, 20, 169], { least: 63, gap: 3 }],
      [[20, 165, 20, 17, 5], { least: 49 }],
    ] as const) {
      const circles = circlesOf(branch("All", leaf("big", 353), flat(...values)), options);
      const alone = circlesOf(flat(...values), options);
      for (const list of [circles, alone]) {
        expect(new Set(list.map(({ id }) => id)).size).toBe(list.length);
        const rest = list.filter(({ merged }) => merged);
        expect(rest.length).toBeLessThanOrEqual(1);
        const small = list.filter(({ node, r }) => node && 2 * r < options.least);
        expect(small.length).toBeLessThanOrEqual(rest.length === 0 ? 1 : 0);
      }
    }
  });

  it("shuts a branch whose circles are all too small, and merges it if it is too", () => {
    const many = (name: string, value: number) =>
      branch(name, ...Array.from({ length: 40 }, (_, i) => leaf(`${name}${i}`, value)));
    const circles = circlesOf(
      branch("All", leaf("big", 10_000), many("fine", 5), many("dust", 0.01), many("ash", 0.01)),
      { least: 10 },
    );
    expect(circles.map(({ id, open }) => [id, open])).toEqual([
      ["/", true],
      ["/big", false],
      ["/fine", false],
      ["///rest", false],
    ]);
    expect(circles[3]?.merged?.map(({ name }) => name)).toEqual(["dust", "ash"]);
  });

  it("draws nothing for nothing or without room, and one circle for one", () => {
    for (const root of [flat(), flat(0), flat(-1, Number.NaN)]) expect(circlesOf(root)).toEqual([]);
    for (const size of [0, Number.NaN]) expect(circlesOf(shop, { size })).toEqual([]);
    expect(circlesOf(leaf("a", 5))).toMatchObject([{ x: 200, y: 200, r: 200 }]);
    expect(circlesOf(flat(0, 7), { gap: 10 })).toMatchObject([
      { r: 200 },
      { id: "/n1", x: 200, y: 200, r: expect.closeTo(190.5, 0) },
    ]);
  });

  it("stays in its place with huge and tiny values, and gaps larger than the whole", () => {
    const cases = [
      circlesOf(flat(1e308, 1e308, 1e300)),
      circlesOf(flat(5e-324, 5e-324, 1e-323)),
      circlesOf(flat(1e300, 1, 1e-300)),
      circlesOf(shop, { gap: 5_000 }),
    ];
    for (const circles of cases) {
      expect(circles.length).toBeGreaterThan(2);
      for (const { x, y, r } of circles) {
        expect(r).toBeGreaterThanOrEqual(0);
        expect(Math.hypot(x - 200, y - 200) + r).toBeLessThanOrEqual(200 + 1e-6);
      }
    }
  });

  it(
    "packs 5,000 leaves in 50 branches under 100 ms, merging too",
    () => {
      const many = branch(
        "All",
        ...Array.from({ length: 50 }, (_, i) =>
          branch(
            `b${i}`,
            ...Array.from({ length: 100 }, (_, k) => leaf(`l${k}`, 1 + ((i * k) % 50))),
          ),
        ),
      );
      const [root] = hierarchy(many) as [HierarchyRecord];
      expect(under(100, () => packHierarchy(root, { size: 500, gap: 1 }))).toBe(true);
      expect(under(100, () => packHierarchy(root, { size: 500, gap: 1, least: 5 }))).toBe(true);
    },
    SLOW,
  );
});
