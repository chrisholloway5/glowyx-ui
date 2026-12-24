import { describe, expect, it } from "vitest";
import {
  type ChordEnd,
  type ChordLayout,
  type ChordOptions,
  chordLayout,
  chordPath,
} from "./chord-layout.js";
import { type Graph, type GraphLink, graph } from "./graph-data.js";

/** Whole numbers below `below`, the same on every run and machine. */
function seeded(seed: number): (below: number) => number {
  let state = seed;
  return (below) => {
    state = (state * 48_271) % 2_147_483_647;
    return state % below;
  };
}

/** Links from a table of amounts: a row for each sender, a column for each receiver. */
const fromTable = (names: string, table: readonly (readonly number[])[]): GraphLink[] =>
  table.flatMap((row, i) =>
    row.map((value, j) => ({ source: names[i] as string, target: names[j] as string, value })),
  );

const moves = fromTable("abcd", [
  [8, 21, 9, 16],
  [12, 6, 14, 9],
  [7, 19, 3, 2],
  [6, 11, 1.5, 9],
]);
const EDGE = 1e-6;

const allEnds = ({ ribbons }: ChordLayout): ChordEnd[] =>
  // A hump of a pair joined in one has a single end.
  ribbons.flatMap(({ source, target, directed }) =>
    !directed && source.node === target.node ? [source] : [source, target],
  );

/** What holds for every picture: the circle is used up, and so is each arc by its ends, edge to edge. */
function expectSound(layout: ChordLayout) {
  const wrong: string[] = [];
  const ends = allEnds(layout);
  const used = layout.groups.filter((group) => group.end > group.start);
  layout.groups.forEach((group, node) => {
    let at = group.start;
    for (const end of ends.filter((e) => e.node === node).sort((a, b) => a.start - b.start)) {
      if (Math.abs(end.start - at) > EDGE) wrong.push(`a gap or an overlap on ${node}`);
      if (!(end.end > end.start)) wrong.push(`an end without a width on ${node}`);
      at = end.end;
    }
    if (Math.abs(at - group.end) > EDGE) wrong.push(`the ends don't fill ${node}`);
  });
  const arcs = used.reduce((sum, { start, end }) => sum + end - start, 0);
  if (used.length > 0 && arcs < 240 - EDGE) wrong.push(`gaps take ${360 - arcs}`);
  for (const { start, end } of layout.groups) {
    if (!(start >= 0 && end <= 360 + EDGE)) wrong.push("outside the circle");
  }
  for (const ribbon of layout.ribbons) {
    if (/N|Inf|e/.test(chordPath(ribbon, 100))) wrong.push("a path that isn't one");
  }
  expect(wrong).toEqual([]);
}

function lay(links: readonly GraphLink[], options?: ChordOptions, nodes?: { id: string }[]) {
  const data = graph(nodes, links);
  const layout = chordLayout(data, options);
  expectSound(layout);
  return { data, layout };
}

/** How many pairs of ribbons cross: each end pair splits the circle, and the other's ends lie on both sides. */
function crossings({ ribbons }: ChordLayout): number {
  const middle = ({ start, end }: ChordEnd) => (start + end) / 2;
  const lines = ribbons.map(({ source, target }) =>
    [middle(source), middle(target)].sort((a, b) => a - b),
  ) as [number, number][];
  let count = 0;
  lines.forEach(([a, b], i) => {
    for (const [c, d] of lines.slice(0, i)) {
      const inside = (x: number) => x > a && x < b;
      if (inside(c) !== inside(d)) count++;
    }
  });
  return count;
}

describe("the arcs", () => {
  it("are shared by what each group sends and receives, with the gaps between them", () => {
    const { layout } = lay(moves, { gap: 5, least: 0 });
    // a sends 54 and receives 33, of 2 × 153.5 in all.
    expect(layout.groups[0]?.value).toBe(87);
    const width = (layout.groups[0]?.end ?? 0) - (layout.groups[0]?.start ?? 0);
    expect(width).toBeCloseTo((87 / 307) * 340, 6);
    expect(layout.groups[0]?.start).toBe(2.5);
    expect((layout.groups[1]?.start ?? 0) - (layout.groups[0]?.end ?? 0)).toBeCloseTo(5, 9);
    expect(layout.groups[3]?.end).toBeCloseTo(357.5, 9);
  });

  it("stand in the nodes' order, or the largest first", () => {
    const order = (options?: ChordOptions) => {
      const { data, layout } = lay(moves, options);
      return data.nodes
        .map((node, i) => ({ id: node.id, start: layout.groups[i]?.start as number }))
        .sort((a, b) => a.start - b.start)
        .map((node) => node.id)
        .join("");
    };
    expect(order()).toBe("abcd");
    // They come to 87, 98, 57.5 and 64.5.
    expect(order({ sort: "value" })).toBe("badc");
  });

  it("leave a third of the circle to the gaps at most, however many there are", () => {
    const ring = Array.from({ length: 300 }, (_, i) => ({
      source: `${i}`,
      target: `${(i + 1) % 300}`,
      value: 1,
    }));
    const { layout } = lay(ring, { gap: 10 });
    const arcs = layout.groups.reduce((sum, { start, end }) => sum + end - start, 0);
    expect(arcs).toBeCloseTo(240, 6);
  });

  it("are empty for a node without links, which takes no gap either", () => {
    const nodes = [{ id: "alone" }, { id: "a" }, { id: "b" }];
    const { layout } = lay([{ source: "a", target: "b", value: 4 }], { gap: 4 }, nodes);
    expect(layout.groups[0]).toEqual({ start: 2, end: 2, value: 0 });
    expect(layout.groups[1]).toEqual({ start: 2, end: 178, value: 4 });
    expect(layout.groups[2]).toEqual({ start: 182, end: 358, value: 4 });
  });

  it("are a full ring for one group alone", () => {
    const { layout } = lay([{ source: "a", target: "a", value: 4 }], { gap: 4 });
    expect(layout.groups).toEqual([{ start: 0, end: 360, value: 8 }]);
  });
});

describe("the ribbons", () => {
  it("are one for each direction, as wide at both ends", () => {
    const { layout } = lay(moves);
    expect(layout.ribbons).toHaveLength(16);
    for (const { source, target } of layout.ribbons) {
      expect(source.value).toBe(target.value);
      expect(source.end - source.start).toBeCloseTo(target.end - target.start, 9);
    }
  });

  it("join a pair in one when undirected, from the end that sends more", () => {
    const { layout } = lay(moves, { directed: false });
    expect(layout.ribbons).toHaveLength(10);
    const pair = layout.ribbons.find(({ links }) => links.includes(1));
    // a sends 21 to b, and b 12 to a.
    expect(pair).toMatchObject({
      source: { node: 0, value: 21 },
      target: { node: 1, value: 12 },
      links: [1, 4],
    });
    // d sends 11 to b, and b 9 to d: here the later node sends more.
    expect(layout.ribbons.find(({ links }) => links.includes(7))).toMatchObject({
      source: { node: 3, value: 11 },
      target: { node: 1, value: 9 },
    });
    expect(layout.groups[0]?.value).toBe(8 + 21 + 9 + 16);
  });

  it("of a pair with links one way only are as wide at both ends", () => {
    for (const link of [
      { source: "a", target: "b", value: 5 },
      { source: "b", target: "a", value: 5 },
    ]) {
      const { layout } = lay([link], { directed: false }, [{ id: "a" }, { id: "b" }]);
      expect(layout.groups.map((group) => group.value)).toEqual([5, 5]);
    }
  });

  it("sum double links and say which", () => {
    const double = [
      { source: "a", target: "b", value: 2 },
      { source: "a", target: "b", value: 3 },
    ];
    expect(lay(double).layout.ribbons).toMatchObject([{ source: { value: 5 }, links: [0, 1] }]);
  });

  it("come from the largest to the smallest, equal ones as in the data", () => {
    const { layout } = lay(moves);
    const values = layout.ribbons.map((ribbon) => ribbon.source.value);
    expect(values).toEqual([...values].sort((a, b) => b - a));
    // 9 stands at a>c, b>d and d>d.
    expect(layout.ribbons.filter((r) => r.source.value === 9).map((r) => r.links[0])).toEqual([
      2, 7, 15,
    ]);
  });

  it("don't cross between neighbours, nor there and back", () => {
    const ring = "abcde".split("").flatMap((id, i, ids) => [
      { source: id, target: ids[(i + 1) % 5] as string, value: 3 },
      { source: ids[(i + 1) % 5] as string, target: id, value: 2 },
      { source: id, target: id, value: 1 },
    ]);
    expect(crossings(lay(ring).layout)).toBe(0);
    expect(crossings(lay(ring, { sort: "value", directed: false }).layout)).toBe(0);
    // Four groups that all exchange: only a and c cross with b and d, two ribbons each way.
    expect(crossings(lay(moves).layout)).toBe(4);
  });

  it("have the least width asked for, taken from the larger ones", () => {
    const links = [
      { source: "a", target: "b", value: 1000 },
      ...Array.from({ length: 20 }, () => ({ source: "a", target: "c", value: 0.001 })).map(
        (link, i) => ({ ...link, target: `c${i}` }),
      ),
    ];
    const { layout } = lay(links, { least: 1.5 });
    const widths = allEnds(layout).map(({ start, end }) => end - start);
    expect(Math.min(...widths)).toBeCloseTo(1.5, 9);
    expect(widths.filter((width) => width < 1.6)).toHaveLength(40);
  });

  it("come to an end when one takes exactly the least width", () => {
    // Six ends share 350 degrees, and 3 of 36 is half of what each could have: rounding puts it now above, now below.
    const { layout } = lay(
      [
        { source: "a", target: "b", value: 5 },
        { source: "c", target: "d", value: 10 },
        { source: "a", target: "e", value: 3 },
      ],
      { least: 60 },
    );
    const [least] = layout.ribbons.slice(-1);
    expect((least?.source.end ?? 0) - (least?.source.start ?? 0)).toBeCloseTo(350 / 12, 6);
  });

  it("still fit when there are more than the least width allows", () => {
    const { layout } = lay(
      Array.from({ length: 900 }, (_, i) => ({ source: "a", target: `${i % 30}`, value: i + 1 })),
      { least: 90 },
    );
    expect(allEnds(layout)).toHaveLength(60);
  });
});

describe("chordPath", () => {
  const end = (node: number, start: number, stop: number): ChordEnd => ({
    node,
    start,
    end: stop,
    value: 1,
  });
  const ribbon = { source: end(0, 0, 90), target: end(1, 180, 270), links: [0], directed: false };

  it("starts at 12 o'clock and runs with the clock, through the middle", () => {
    expect(chordPath(ribbon, 100)).toBe(
      "M0 -100A100 100 0 0 1 70.711 -70.711A100 100 0 0 1 100 0Q0 0 0 100A100 100 0 0 1 -70.711 70.711A100 100 0 0 1 -100 0Q0 0 0 -100Z".replace(
        /-0(?=[ ,A-Z])/g,
        "0",
      ),
    );
  });

  it("ends a directed ribbon in a point on the circle", () => {
    const narrow = chordPath({ ...ribbon, directed: true, target: end(1, 178, 182) }, 100);
    // The tip is the one place at the target's end that touches the circle.
    expect(narrow).toContain("L0 100L");
    expect(narrow.match(/A/g)).toHaveLength(2);
    // A wide end has shoulders that follow the circle.
    const wide = chordPath({ ...ribbon, directed: true }, 100);
    expect(wide).toContain("L-70.711 70.711L");
    expect(wide.match(/A92 92/g)).toHaveLength(4);
  });

  it("draws what stays in a group as a hump on its arc", () => {
    const hump = chordPath({ ...ribbon, source: end(0, 0, 10), target: end(0, 10, 20) }, 100);
    expect(hump).toMatch(/^M0 -100A.*C.* 0 -75\.\d+ 0 -100Z$/);
    expect(hump).not.toContain("Q");
  });

  it("draws a full circle, which one arc can't", () => {
    const full = { ...ribbon, source: end(0, 0, 360), target: end(0, 0, 360) };
    expect(chordPath(full, 50)).toContain("A50 50 0 0 1 0 50A50 50 0 0 1 0 -50");
  });

  it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY])("holds no NaN for a radius of %d", (r) => {
    expect(chordPath({ ...ribbon, directed: true }, r)).not.toMatch(/[NIe]/);
  });
});

describe("numbers that break other layouts", () => {
  it("nothing", () => {
    expect(chordLayout(graph(null, []))).toEqual({ groups: [], ribbons: [] });
    expect(chordLayout(graph([{ id: "a" }], [])).ribbons).toEqual([]);
  });

  it.each([
    ["huge", [Number.MAX_VALUE, Number.MAX_VALUE, Number.MAX_VALUE]],
    ["tiny", [Number.MIN_VALUE, Number.MIN_VALUE, Number.MIN_VALUE]],
    ["huge beside tiny", [Number.MAX_VALUE, Number.MIN_VALUE, 1]],
    ["all equal", [4, 4, 4]],
  ])("%s", (_, values) => {
    const links = values.map((value, i) => ({ source: `${i}`, target: `${(i + 1) % 3}`, value }));
    for (const directed of [true, false]) {
      const { layout } = lay(links, { directed });
      for (const { value } of layout.groups) expect(Number.isFinite(value)).toBe(true);
    }
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, -4, 0, 1e9])("a gap or a least of %d", (n) => {
    lay(moves, { gap: n, least: n });
  });
});

it("is sound for 200 made-up graphs", () => {
  for (let seed = 1; seed <= 200; seed++) {
    const random = seeded(seed);
    const count = 1 + random(20);
    const links = Array.from({ length: random(60) }, () => ({
      source: `${random(count)}`,
      target: `${random(count)}`,
      value: 10 ** (random(9) - 4),
    }));
    lay(links, {
      gap: random(20),
      least: random(4),
      directed: random(2) === 0,
      sort: random(2) ? "data" : "value",
    });
  }
});

it("gives the same picture twice, and leaves the graph as it was", () => {
  const data: Graph = graph(null, moves);
  const before = JSON.stringify(data);
  const first = JSON.stringify(chordLayout(data));
  expect(JSON.stringify(chordLayout(data))).toBe(first);
  expect(JSON.stringify(data)).toBe(before);
});

/** The quickest of five runs in milliseconds, since a busy machine makes any one of them slow. */
function quickest(run: () => void): number {
  const times = Array.from({ length: 5 }, () => {
    const start = performance.now();
    run();
    return performance.now() - start;
  });
  return Math.min(...times);
}

it("lays out 10,000 links between 100 groups in a few milliseconds", () => {
  const random = seeded(3);
  const data = graph(
    null,
    Array.from({ length: 10_000 }, (_, i) => ({
      source: `${i % 100}`,
      target: `${Math.floor(i / 100)}`,
      value: 1 + random(50),
    })),
  );
  // About 15 ms on a quiet machine. The limit only catches work that grows with the square.
  expect(quickest(() => chordLayout(data))).toBeLessThan(300);
});
