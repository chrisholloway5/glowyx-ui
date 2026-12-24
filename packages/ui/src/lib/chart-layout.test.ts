import { describe, expect, it } from "vitest";
import { hexbin, type LabelToPlace, placeLabels, spreadLabels, swarm } from "./chart-layout.js";

/** Values from 0 to 1 that look random and are the same on every run. */
function scattered(count: number, seed = 1): number[] {
  let state = seed;
  return Array.from({ length: count }, () => {
    state = (Math.imul(state, 1_103_515_245) + 12_345) & 0x7fffffff;
    return state / 0x7fffffff;
  });
}

function fastest(run: () => unknown): number {
  return Math.min(
    ...[0, 1, 2].map(() => {
      const start = performance.now();
      run();
      return performance.now() - start;
    }),
  );
}

const plot = { width: 600, height: 200 };

/** Dots in pixels, with the radius they are drawn with. */
const inPixels = (
  { dots, scale }: ReturnType<typeof swarm>,
  size: { width: number; height: number },
  radius: number | readonly (number | null)[],
) =>
  dots.flatMap((dot, i) =>
    dot
      ? {
          x: (dot.x / 100) * size.width,
          y: (dot.y / 100) * size.height,
          r: (typeof radius === "number" ? radius : (radius[i] ?? 0)) * scale,
        }
      : [],
  );

/** How deep the two dots that overlap most lie in each other, in pixels. */
function deepest(dots: readonly { x: number; y: number; r: number }[]): number {
  let worst = Number.NEGATIVE_INFINITY;
  dots.forEach((a, i) => {
    for (const b of dots.slice(i + 1)) {
      worst = Math.max(worst, a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y));
    }
  });
  return worst;
}

describe("swarm", () => {
  it("leaves dots with room on the middle line, and every dot at its value", () => {
    expect(swarm([10, 50, 90], { size: plot, radius: 4 })).toEqual({
      dots: [
        { x: 10, y: 50 },
        { x: 50, y: 50 },
        { x: 90, y: 50 },
      ],
      scale: 1,
    });
    const places = scattered(300).map((value) => value * 100);
    const { dots } = swarm(places, { size: plot, radius: 4 });
    expect(dots.map((dot) => dot?.x)).toEqual(places);
  });

  it("lets no two dots overlap while there is room, and moves them no further than needed", () => {
    const places = scattered(300).map((value) => 30 + value * 40);
    const result = swarm(places, { size: plot, radius: 4 });
    expect(result.scale).toBe(1);
    expect(deepest(inPixels(result, plot, 4))).toBeLessThan(1e-6);
    // Three at one place: one in the middle, one above, one below.
    expect(swarm([50, 50, 50], { size: plot, radius: 5 }).dots.map((dot) => dot?.y)).toEqual([
      50, 45, 55,
    ]);
  });

  it("keeps bubbles apart by their own sizes", () => {
    const radius = scattered(120, 9).map((value) => 2 + value * 14);
    const places = scattered(120).map((value) => value * 100);
    const size = { width: 900, height: 400 };
    const result = swarm(places, { size, radius });
    expect(result.scale).toBe(1);
    expect(deepest(inPixels(result, size, radius))).toBeLessThan(1e-6);
  });

  it("never lets a crowd of bubbles leave the lane", () => {
    const radius = scattered(200, 9).map((value) => 2 + value * value * 14);
    const places = scattered(200).map((value) => 30 + value * 40);
    const size = { width: 760, height: 120 };
    const result = swarm(places, { size, radius });
    expect(result.scale).toBeCloseTo(1.5 / Math.min(...radius), 9);
    for (const { y, r } of inPixels(result, size, radius)) {
      expect(y - r).toBeGreaterThanOrEqual(-1e-6);
      expect(y + r).toBeLessThanOrEqual(120 + 1e-6);
    }
  });

  it("shrinks bubbles also when one of them has no size", () => {
    const places = scattered(150).map((value) => value * 100);
    const radius = scattered(150, 9).map((value, i) => (i === 40 ? null : 4 + value * 6));
    const size = { width: 700, height: 120 };
    const result = swarm(places, { size, radius });
    expect(result.scale).toBeLessThan(1);
    const sized = inPixels(result, size, radius).filter((dot) => dot.r > 0);
    expect(sized).toHaveLength(149);
    expect(deepest(sized)).toBeLessThan(1e-6);
  });

  it("gives lanes one dot size when each is laid out again with the smallest scale", () => {
    const size = { width: 500, height: 70 };
    const lanes = [60, 150, 400].map((count) => scattered(count, count).map((v) => 20 + v * 60));
    const scale = Math.min(...lanes.map((lane) => swarm(lane, { size, radius: 6 }).scale));
    expect(scale).toBeLessThan(1);
    for (const lane of lanes) {
      expect(swarm(lane, { size, radius: 6 * scale }).scale).toBeCloseTo(1, 9);
    }
  });

  it("shrinks all dots together when the lane is too low, and stays in it", () => {
    const places = scattered(400).map((value) => 40 + value * 20);
    const size = { width: 600, height: 60 };
    const result = swarm(places, { size, radius: 6 });
    expect(result.scale).toBeLessThan(1);
    expect(result.scale * 6).toBeGreaterThanOrEqual(1.5);
    const dots = inPixels(result, size, 6);
    expect(deepest(dots)).toBeLessThan(1e-6);
    for (const { y, r } of dots) {
      expect(y - r).toBeGreaterThanOrEqual(-1e-6);
      expect(y + r).toBeLessThanOrEqual(60 + 1e-6);
    }
  });

  it("stops at 3 px and then overlaps evenly inside the lane", () => {
    const size = { width: 600, height: 60 };
    const result = swarm(new Array(101).fill(50), { size, radius: 6 });
    expect(result.scale).toBe(0.25);
    const heights = inPixels(result, size, 6)
      .map((dot) => dot.y)
      .sort((a, b) => a - b);
    expect(heights[0]).toBeCloseTo(1.5, 9);
    expect(heights.at(-1)).toBeCloseTo(58.5, 9);
    heights.slice(1).forEach((y, i) => {
      expect(y - (heights[i] as number)).toBeCloseTo(0.57, 9);
    });
    // With a little too many, the shape of a swarm stays: every dot keeps the same distance.
    const some = swarm(new Array(25).fill(50), { size, radius: 6 });
    expect(some.scale).toBe(0.25);
    expect(deepest(inPixels(some, size, 6))).toBeLessThan(1.5);
    // Dots that are small already keep their size.
    expect(swarm(new Array(300).fill(50), { size, radius: 1 }).scale).toBe(1);
  });

  it("stands upright with a vertical value axis", () => {
    const { dots } = swarm([20, 20], {
      size: { width: 100, height: 300 },
      radius: 5,
      orientation: "vertical",
    });
    expect(dots).toEqual([
      { x: 50, y: 20 },
      { x: 40, y: 20 },
    ]);
  });

  it("gives the same places for the same values", () => {
    const places = scattered(900).map((value) => Math.round(value * 40));
    const options = { size: { width: 320, height: 90 }, radius: 3 };
    expect(swarm(places, options)).toEqual(swarm([...places], options));
  });

  it("takes missing values, no values and a plot without a size", () => {
    expect(swarm([], { size: plot, radius: 4 })).toEqual({ dots: [], scale: 1 });
    expect(swarm([null, 5, Number.NaN, undefined], { size: plot, radius: 4 }).dots).toEqual([
      null,
      { x: 5, y: 50 },
      null,
      null,
    ]);
    for (const size of [
      { width: 0, height: 0 },
      { width: Number.NaN, height: 10 },
    ]) {
      expect(swarm([5, 5], { size, radius: 4 })).toEqual({
        dots: [
          { x: 5, y: 50 },
          { x: 5, y: 50 },
        ],
        scale: 1,
      });
    }
    for (const radius of [0, -1, Number.NaN, []]) {
      expect(swarm([5, 5], { size: plot, radius }).dots[1]).toEqual({ x: 5, y: 50 });
    }
  });

  it("knows two orientations", () => {
    // @ts-expect-error There is no third.
    swarm([], { size: plot, radius: 4, orientation: "upright" });
  });
});

describe("placeLabels", () => {
  const label = (x: number, y: number, more: Partial<LabelToPlace> = {}): LabelToPlace => ({
    x,
    y,
    width: 60,
    height: 16,
    ...more,
  });
  const boxOf = ({ width, height }: LabelToPlace, place: { x: number; y: number }) => {
    const left = (place.x / 100) * plot.width;
    const top = (place.y / 100) * plot.height;
    return { left, top, right: left + width, bottom: top + height };
  };

  it("tries the end, the start, above and below in turn", () => {
    // At the end: 4 px of dot and 4 of air beside it, and the middle of the label at its height.
    expect(placeLabels([label(50, 50)], { size: plot })).toEqual([
      { x: (308 / 600) * 100, y: (92 / 200) * 100, side: "end" },
    ]);
    const sides = placeLabels(
      [0, 1, 2, 3, 4].map(() => label(50, 50)),
      { size: plot },
    ).map((place) => place?.side);
    expect(sides).toEqual(["end", "start", "above", "below", undefined]);
    expect(placeLabels([label(98, 50)], { size: plot })[0]?.side).toBe("start");
  });

  it("lets no label cover another or a dot, or leave the plot", () => {
    const xs = scattered(400, 3);
    const labels = scattered(400, 8).map((y, i) =>
      label((xs[i] as number) * 100, y * 100, { width: 20 + (i % 7) * 9, weight: i % 5 }),
    );
    const places = placeLabels(labels, { size: plot });
    const boxes = places.flatMap((place, i) =>
      place ? boxOf(labels[i] as LabelToPlace, place) : [],
    );
    expect(boxes.length).toBeGreaterThan(5);
    boxes.forEach((a, i) => {
      expect(a.left).toBeGreaterThanOrEqual(-1e-6);
      expect(a.top).toBeGreaterThanOrEqual(-1e-6);
      expect(a.right).toBeLessThanOrEqual(plot.width + 1e-6);
      expect(a.bottom).toBeLessThanOrEqual(plot.height + 1e-6);
      for (const b of boxes.slice(i + 1)) {
        const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const down = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        expect(Math.min(across, down)).toBeLessThan(1e-6);
      }
      for (const dot of labels) {
        const x = (dot.x / 100) * plot.width;
        const y = (dot.y / 100) * plot.height;
        const inside = x > a.left && x < a.right && y > a.top && y < a.bottom;
        expect(inside).toBe(false);
      }
    });
    expect(placeLabels(labels, { size: plot })).toEqual(places);
  });

  it("gives the room to the label with the most weight, then to the first", () => {
    // Wide enough that only one of the two fits, on any side.
    const wide = { width: 500, height: 90 };
    const size = { width: 600, height: 100 };
    const pair = [label(10, 50, wide), label(10, 50, { ...wide, weight: 2 })];
    expect(placeLabels(pair, { size }).map(Boolean)).toEqual([false, true]);
    expect(placeLabels([...pair].reverse(), { size }).map(Boolean)).toEqual([true, false]);
    const equal = [label(10, 50, wide), label(10, 50, wide)];
    expect(placeLabels(equal, { size }).map(Boolean)).toEqual([true, false]);
  });

  it("keeps off marks that have no label", () => {
    const place = (avoid: { x: number; y: number; radius: number }[]) =>
      placeLabels([label(50, 50)], { size: plot, avoid })[0]?.side;
    expect(place([{ x: 55, y: 50, radius: 4 }])).toBe("start");
    expect(place([{ x: 80, y: 50, radius: 4 }])).toBe("end");
  });

  it("has no place for a label without a size or a point outside the plot", () => {
    const labels = [
      label(50, 50, { width: 0 }),
      label(50, 50, { height: Number.NaN }),
      label(-1, 50),
      label(50, 101),
      label(Number.NaN, 50),
      label(20, 20, { width: 700 }),
    ];
    expect(placeLabels(labels, { size: plot })).toEqual(labels.map(() => null));
    expect(placeLabels([label(5, 5)], { size: { width: 0, height: 0 } })).toEqual([null]);
    expect(placeLabels([], { size: plot })).toEqual([]);
  });
});

describe("spreadLabels", () => {
  it("leaves labels with room where they are", () => {
    expect(spreadLabels([80, 10, 40], 20, 100)).toEqual([80, 10, 40]);
    expect(spreadLabels([], 20, 100)).toEqual([]);
    expect(spreadLabels([5], 20, 100)).toEqual([5]);
  });

  it("spreads close ones to both sides alike, in the order they had", () => {
    expect(spreadLabels([50, 50, 50, 50, 50], 10, 100)).toEqual([30, 40, 50, 60, 70]);
    expect(spreadLabels([52, 48], 10, 100)).toEqual([55, 45]);
    // The third is pushed by the pair, and all three move as little as they can together.
    expect(spreadLabels([40, 40, 48], 10, 100)).toEqual([
      expect.closeTo(32.6666667, 5),
      expect.closeTo(42.6666667, 5),
      expect.closeTo(52.6666667, 5),
    ]);
  });

  it("stays between 0 and max", () => {
    expect(spreadLabels([0, 2, 100, 99], 10, 100)).toEqual([0, 10, 100, 90]);
    expect(spreadLabels([-30, 400], 10, 100)).toEqual([0, 100]);
    // More labels than room: as far apart as it goes.
    expect(spreadLabels([9, 1, 1, 1, 1], 50, 100)).toEqual([100, 0, 25, 50, 75]);
    expect(spreadLabels([1, 2], 10, 0)).toEqual([0, 0]);
    expect(spreadLabels([Number.NaN, 60], 10, Number.NaN)).toEqual([0, 0]);
  });

  it("takes a height for each label", () => {
    // Half of 10 and half of 30.
    expect(spreadLabels([50, 50], [10, 30], 100)).toEqual([40, 60]);
  });

  it("keeps order and distance for any labels, and moves none more than others could take off it", () => {
    for (let seed = 1; seed < 200; seed++) {
      const positions = scattered(2 + (seed % 25), seed).map((value) => value * 300);
      const spread = spreadLabels(positions, 12, 300);
      const order = positions
        .map((_, i) => i)
        .sort((a, b) => (positions[a] ?? 0) - (positions[b] ?? 0));
      order.slice(1).forEach((i, k) => {
        const step = (spread[i] as number) - (spread[order[k] as number] as number);
        expect(step).toBeGreaterThan(Math.min(12, 300 / (positions.length - 1)) - 1e-6);
      });
      expect(Math.min(...spread)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...spread)).toBeLessThanOrEqual(300);
    }
  });
});

describe("hexbin", () => {
  const cloud = (count: number) => {
    const ys = scattered(count, 77);
    return scattered(count).map((x, i) => ({ x: x * 100, y: (ys[i] as number) * 100 }));
  };

  it.each(["hexagon", "square"] as const)("counts every point once in a %s", (cell) => {
    const points = cloud(3_000);
    const cells = hexbin([...points, { x: null, y: 1 }, { x: 1, y: Number.NaN }], {
      size: plot,
      radius: 9,
      cell,
    });
    expect(cells.reduce((sum, { count }) => sum + count, 0)).toBe(3_000);
    const members = cells.flatMap((one) => one.members);
    expect(new Set(members).size).toBe(3_000);
    expect(cells.every(({ count, members }) => count === members.length && count > 0)).toBe(true);
    expect(new Set(cells.map(({ x, y }) => `${x} ${y}`)).size).toBe(cells.length);
  });

  it("puts each point into the cell whose middle is nearest", () => {
    const points = cloud(800);
    const cells = hexbin(points, { size: plot, radius: 14 });
    const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
      Math.hypot(((a.x - b.x) / 100) * plot.width, ((a.y - b.y) / 100) * plot.height);
    for (const cell of cells) {
      for (const i of cell.members) {
        const point = points[i] as { x: number; y: number };
        expect(distance(point, cell)).toBeLessThanOrEqual(14 + 1e-9);
        const nearest = Math.min(...cells.map((other) => distance(point, other)));
        expect(distance(point, cell)).toBeCloseTo(nearest, 6);
      }
    }
  });

  it.each([
    { width: 600, height: 300 },
    { width: 300, height: 600 },
  ])("is regular on the screen at $width by $height", (size) => {
    const cells = hexbin(cloud(4_000), { size, radius: 20 });
    const middle = cells.find((cell) => Math.hypot(cell.x - 50, cell.y - 50) < 8);
    if (!middle) throw new Error("no cell in the middle");
    const near = cells
      .map((cell) =>
        Math.hypot(
          ((cell.x - middle.x) / 100) * size.width,
          ((cell.y - middle.y) / 100) * size.height,
        ),
      )
      .sort((a, b) => a - b);
    for (const distance of near.slice(1, 7)) expect(distance).toBeCloseTo(20 * Math.sqrt(3), 9);
    expect(near[7]).toBeCloseTo(60, 9);
  });

  it("gives a point on an edge to one cell, and lists cells by row and column", () => {
    const cells = hexbin(
      [
        { x: 50, y: 100 },
        { x: 50, y: 0 },
        { x: 0, y: 0 },
        { x: 25, y: 0 },
      ],
      { size: { width: 40, height: 40 }, radius: 10, cell: "square" },
    );
    expect(cells).toEqual([
      { x: 0, y: 0, count: 1, members: [2] },
      { x: 50, y: 0, count: 2, members: [1, 3] },
      { x: 50, y: 100, count: 1, members: [0] },
    ]);
  });

  it("has no cells without points, size or radius", () => {
    expect(hexbin([], { size: plot, radius: 9 })).toEqual([]);
    expect(hexbin([{ x: 1, y: 1 }], { size: { width: 0, height: 9 }, radius: 9 })).toEqual([]);
    for (const radius of [0, -1, Number.NaN]) {
      expect(hexbin([{ x: 1, y: 1 }], { size: plot, radius })).toEqual([]);
    }
  });
});

it("places thousands of marks without a pause that anybody sees", () => {
  // Some milliseconds each on a quiet machine. The limit is wide, and still far below what n² would take.
  const places = scattered(5_000).map((value) => value * 100);
  const ys = scattered(100_000, 5);
  const points = scattered(100_000).map((x, i) => ({ x: x * 100, y: (ys[i] as number) * 100 }));
  const size = { width: 800, height: 400 };
  const labels = points.slice(0, 5_000).map((point) => ({ ...point, width: 50, height: 16 }));
  for (const [name, run] of Object.entries({
    swarm: () => swarm(places, { size, radius: 4 }),
    "a swarm of equal values": () => swarm(new Array(5_000).fill(50), { size, radius: 4 }),
    "a swarm that is too high": () => swarm(places, { size: { ...size, height: 40 }, radius: 4 }),
    placeLabels: () => placeLabels(labels, { size }),
    spreadLabels: () => spreadLabels(places, 12, 400),
    hexbin: () => hexbin(points, { size, radius: 8 }),
  })) {
    expect(fastest(run), name).toBeLessThan(600);
  }
});
