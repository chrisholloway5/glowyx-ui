import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { type ForceLink, type ForceNode, type ForcePosition, forceLayout } from "./force-layout.js";

const nodesOf = (count: number): ForceNode[] =>
  Array.from({ length: count }, (_, i) => ({ id: `n${i}` }));

/** Each node after the first linked with `each` earlier ones, the first ones most: the same on every run. */
function network(count: number, each: number) {
  let state = 1;
  const next = () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
  const links: ForceLink[] = [];
  for (let i = 1; i < count; i++) {
    for (let k = 0; k < Math.min(i, each); k++) {
      links.push({ source: i, target: Math.floor(next() * next() * i) });
    }
  }
  return { nodes: nodesOf(count), links };
}

const distance = (a: ForcePosition | undefined, b: ForcePosition | undefined) =>
  a && b ? Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2) : Number.NaN;

/** The smallest room between two nodes' edges. */
function leastGap(places: readonly ForcePosition[], radius: (i: number) => number) {
  let least = Number.POSITIVE_INFINITY;
  places.forEach((a, i) => {
    for (let j = i + 1; j < places.length; j++) {
      least = Math.min(least, distance(a, places[j]) - radius(i) - radius(j));
    }
  });
  return least;
}

function expectInside(
  places: readonly ForcePosition[],
  radius: (i: number) => number,
  width = 640,
  height = 400,
) {
  places.forEach(({ x, y }, i) => {
    expect(x).toBeGreaterThanOrEqual(radius(i) - 0.01);
    expect(x).toBeLessThanOrEqual(width - radius(i) + 0.01);
    expect(y).toBeGreaterThanOrEqual(radius(i) - 0.01);
    expect(y).toBeLessThanOrEqual(height - radius(i) + 0.01);
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("forceLayout", () => {
  it("places nothing, one node in the middle, and two side by side", () => {
    expect(forceLayout({ nodes: [], links: [] })).toEqual([]);
    expect(forceLayout({ nodes: nodesOf(1), links: [] })).toEqual([{ id: "n0", x: 320, y: 200 }]);
    const [a, b] = forceLayout({ nodes: nodesOf(2), links: [{ source: "n0", target: "n1" }] });
    expect(distance(a, b)).toBeGreaterThan(50);
  });

  it("gives the same picture on every run, whatever a browser's own arithmetic", () => {
    const graph = network(60, 2);
    const first = forceLayout(graph);
    // The language leaves the last digit of these to the browser, and random to chance.
    for (const name of ["random", "sin", "cos", "atan2", "pow", "exp", "log", "hypot"] as const) {
      vi.spyOn(Math, name).mockImplementation(() => {
        throw new Error(`Math.${name} differs between browsers`);
      });
    }
    expect(forceLayout(graph)).toEqual(first);
  });

  it("gives this picture on every system", () => {
    const links = [
      { source: 0, target: 1 },
      { source: 0, target: 2 },
      { source: 1, target: 3 },
      { source: 1, target: 4 },
      { source: 2, target: 3 },
    ];
    const places = forceLayout({ nodes: nodesOf(7), links }, { radius: 10 });
    expect(places.map(({ x, y }) => [x, y])).toEqual([
      [220.15, 245.33],
      [429.18, 139.73],
      [10, 139.91],
      [220.02, 34.27],
      [630, 139.77],
      [10, 365.73],
      [130.4, 365.73],
    ]);
  });

  it("changes nothing it is given", () => {
    const graph = network(12, 1);
    const before = structuredClone(graph);
    const from = Object.freeze(forceLayout(graph).map((place) => Object.freeze(place)));
    forceLayout({ nodes: Object.freeze(graph.nodes), links: Object.freeze(graph.links) }, { from });
    expect(graph).toEqual(before);
  });

  it("takes links by id and by place, and leaves out those that lead nowhere", () => {
    const nodes = nodesOf(4);
    const byPlace = forceLayout({ nodes, links: [{ source: 0, target: 1 }] });
    const byId = forceLayout({
      nodes,
      links: [
        { source: "n0", target: "n1" },
        { source: "n1", target: "n0" },
        { source: "n2", target: "n2" },
        { source: "n3", target: "nobody" },
        { source: 9, target: Number.NaN },
      ],
    });
    expect(byId).toEqual(byPlace);
  });

  it("puts linked nodes nearer together than others", () => {
    const { nodes, links } = network(60, 1);
    const places = forceLayout({ nodes, links });
    const linked = links.map((link) =>
      distance(places[link.source as number], places[link.target as number]),
    );
    const all = places.flatMap((a, i) => places.slice(i + 1).map((b) => distance(a, b)));
    const mean = (list: number[]) => list.reduce((sum, one) => sum + one, 0) / list.length;
    expect(mean(linked)).toBeLessThan(mean(all) / 3);
  });

  it("opens a ring, so that no link crosses another", () => {
    const count = 14;
    const links = nodesOf(count).map((_, i) => ({ source: i, target: (i + 1) % count }));
    const places = forceLayout({ nodes: nodesOf(count), links });
    // A ring that doesn't cross itself turns one way: its area is about that of its outline.
    const area = places.reduce((sum, a, i) => {
      const b = places[(i + 1) % count] as ForcePosition;
      return sum + (a.x * b.y - b.x * a.y) / 2;
    }, 0);
    expect(Math.abs(area)).toBeGreaterThan(640 * 400 * 0.2);
  });

  it.each([3, 23, 60, 200, 500])("keeps %d nodes apart and inside", (count) => {
    for (const each of [0, 1, 3]) {
      const places = forceLayout(network(count, each));
      expect(leastGap(places, () => 6)).toBeGreaterThan(3.98);
      expectInside(places, () => 6);
    }
  });

  it("keeps large and small nodes apart", () => {
    const graph = network(50, 1);
    const radius = (i: number) => (i % 7 === 0 ? 26 : 4);
    const places = forceLayout(graph, {
      radius: (node) => radius(Number(node.id.slice(1))),
      gap: 0,
    });
    expect(leastGap(places, radius)).toBeGreaterThan(-0.02);
    expectInside(places, radius);
  });

  it("packs loose parts beside the main one", () => {
    const { nodes, links } = network(24, 2);
    const places = forceLayout({
      nodes: [...nodes, ...nodesOf(40).slice(24)],
      links: [...links, { source: 25, target: 26 }, { source: 27, target: 28 }],
    });
    expectInside(places, () => 6);
    // Each part has a box of its own.
    const boxOf = (own: readonly ForcePosition[]) => ({
      left: Math.min(...own.map((place) => place.x)),
      right: Math.max(...own.map((place) => place.x)),
      top: Math.min(...own.map((place) => place.y)),
      bottom: Math.max(...own.map((place) => place.y)),
    });
    const main = boxOf(places.slice(0, 24));
    for (const { x, y } of places.slice(24)) {
      expect(x > main.left && x < main.right && y > main.top && y < main.bottom).toBe(false);
    }
  });

  it("gives each group a place of its own", () => {
    const { nodes, links } = network(40, 2);
    const grouped = nodes.map((node, i) => ({ ...node, group: i % 5 === 4 ? null : `g${i % 5}` }));
    const places = forceLayout({ nodes: grouped, links }, { groups: true });
    expect(leastGap(places, () => 6)).toBeGreaterThan(3.98);
    const middles = [0, 1, 2, 3, 4].map((group) => {
      const own = places.filter((_, i) => i % 5 === group);
      const id = `${group}`;
      return {
        id,
        x: own.reduce((sum, one) => sum + one.x, 0) / own.length,
        y: own.reduce((sum, one) => sum + one.y, 0) / own.length,
      };
    });
    places.forEach((place, i) => {
      const nearest = middles.reduce((a, b) => (distance(place, a) <= distance(place, b) ? a : b));
      expect(nearest.id).toBe(`${i % 5}`);
    });
  });

  it("keeps links as long as asked where there is room", () => {
    const places = forceLayout(network(8, 1), { distance: 30, radius: 5 });
    for (const { source, target } of network(8, 1).links) {
      const edge = distance(places[source as number], places[target as number]) - 10;
      expect(edge).toBeGreaterThan(18);
      expect(edge).toBeLessThan(60);
    }
  });

  it("spreads nodes further with more charge", () => {
    const size = (charge: number) => {
      const xs = forceLayout(network(12, 1), { distance: 20, charge }).map((place) => place.x);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(size(4)).toBeGreaterThan(size(1));
  });

  it("leaves what was there in its place when nodes come and go", () => {
    const { nodes, links } = network(40, 2);
    const before = forceLayout({ nodes, links });
    const next = nodesOf(48).slice(1);
    const after = forceLayout(
      {
        nodes: next,
        links: [
          { source: "n40", target: "n3" },
          { source: "n41", target: "n40" },
          { source: "n42", target: "n43" },
          { source: "n5", target: "n9" },
        ],
      },
      { from: before },
    );
    const placeOf = (id: string) => after.find((place) => place.id === id);
    for (const place of before.slice(1)) expect(placeOf(place.id)).toEqual(place);
    expect(leastGap(after, () => 6)).toBeGreaterThan(3.98);
    expectInside(after, () => 6);
    // A new one stands beside what it is linked with.
    expect(distance(placeOf("n40"), placeOf("n3"))).toBeLessThan(150);
    expect(distance(placeOf("n41"), placeOf("n40"))).toBeLessThan(150);
  });

  it("stands a large new node beside its own, however short the links", () => {
    const from = [{ id: "n0", x: 634, y: 394 }];
    const [old, added] = forceLayout(
      { nodes: nodesOf(2), links: [{ source: 0, target: 1 }] },
      { from, distance: 10, radius: (node) => (node.id === "n1" ? 40 : 6) },
    );
    expect(old).toEqual(from[0]);
    expect(distance(old, added) - 46).toBeLessThan(40);
  });

  it("moves nothing when the same nodes come again", () => {
    // In a box with little to spare, where many are just as near as they may be.
    for (let count = 40; count < 56; count += 3) {
      const graph = network(count, 2);
      const options = {
        width: 300,
        height: 200,
        radius: (node: ForceNode) => 3 + ((Number(node.id.slice(1)) * 7) % 11),
      };
      const from = forceLayout(graph, options);
      expect(forceLayout(graph, { ...options, from }), `${count} nodes`).toEqual(from);
    }
  });

  it("puts a new node of a group among its group", () => {
    const nodes = nodesOf(20).map((node, i) => ({ ...node, group: i % 2 ? "a" : "b" }));
    const before = forceLayout({ nodes, links: [] }, { groups: true });
    const after = forceLayout(
      { nodes: [...nodes, { id: "new", group: "a" }], links: [] },
      { groups: true, from: before },
    );
    const added = after.at(-1) as ForcePosition;
    const nearest = after
      .slice(0, -1)
      .reduce((a, b) => (distance(added, a) < distance(added, b) ? a : b));
    expect(nodes.find((node) => node.id === nearest.id)?.group).toBe("a");
  });

  it("moves old nodes only where they'd overlap or stand outside", () => {
    const from = [
      { id: "n0", x: 100, y: 100 },
      { id: "n1", x: 100, y: 100 },
      { id: "n2", x: 9000, y: Number.NaN },
      { id: "n3", x: 9000, y: 50 },
      { id: "gone", x: 1, y: 1 },
    ];
    const places = forceLayout({ nodes: nodesOf(4), links: [] }, { from });
    expect(leastGap(places, () => 6)).toBeGreaterThan(3.98);
    expect(places[3]).toEqual({ id: "n3", x: 634, y: 50 });
  });

  it("takes any number without breaking", () => {
    const odd = [Number.NaN, Number.POSITIVE_INFINITY, -5, 0, 1e-9, 1e12];
    for (const value of odd) {
      const places = forceLayout(network(9, 1), {
        width: value,
        height: value,
        radius: value,
        gap: value,
        distance: value,
        charge: value,
        steps: Math.min(value, 300),
      });
      expect(places).toHaveLength(9);
      for (const { x, y } of places) {
        expect(Number.isFinite(x), `${value}`).toBe(true);
        expect(Number.isFinite(y), `${value}`).toBe(true);
      }
    }
  });

  it("gives every node its place when ids repeat or nodes share a group name with nothing", () => {
    const nodes = [
      { id: "a" },
      { id: "a" },
      { id: "" },
      { id: "__proto__" },
      { id: "constructor" },
    ];
    const places = forceLayout({ nodes, links: [{ source: "__proto__", target: "constructor" }] });
    expect(places.map((place) => place.id)).toEqual(nodes.map((node) => node.id));
    expect(leastGap(places, () => 6)).toBeGreaterThan(3.98);
  });

  it("settles 500 nodes with 2,000 links in a moment, and 5,000 in reasonable time", () => {
    // The best of a few runs: other work on the machine makes one slower, never faster.
    const best = (graph: ReturnType<typeof network>) => {
      let least = Number.POSITIVE_INFINITY;
      for (let i = 0; i < 8 && least > 250; i++) {
        const start = performance.now();
        forceLayout(graph);
        least = Math.min(least, performance.now() - start);
      }
      return least;
    };
    // 45 ms and 130 ms on a desktop, but GitHub's machine once took 104 ms for the first. If each node
    // looked at every other one, a desktop would take 600 ms and 10 seconds.
    expect(best(network(500, 4))).toBeLessThan(500);
    expect(best(network(5000, 1))).toBeLessThan(1500);
  }, 30_000);

  it("knows the caller's node in radius", () => {
    const nodes = [{ id: "a", weight: 3 }];
    forceLayout(
      { nodes, links: [] },
      {
        radius: (node) => {
          expectTypeOf(node).toEqualTypeOf<{ id: string; weight: number }>();
          return node.weight;
        },
      },
    );
    // @ts-expect-error A node has an id.
    forceLayout({ nodes: [{ name: "a" }], links: [] }, { radius: 1 });
    // @ts-expect-error d3's strength is another scale: here 1 is as usual.
    forceLayout({ nodes, links: [] }, { strength: -30 });
  });
});
