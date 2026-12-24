import { describe, expect, expectTypeOf, it } from "vitest";
import {
  type LayeredBox,
  type LayeredLayout,
  type LayeredLayoutOptions,
  type LayeredLink,
  type LayeredNode,
  layeredLayout,
} from "./layered-layout.js";

const nodeSize = { width: 100, height: 40 };

/** A graph from "a>b b>c d": links with an arrow, single nodes without. */
function read(text: string) {
  const nodes: LayeredNode[] = [];
  const links: LayeredLink[] = [];
  for (const word of text.split(" ")) {
    const [source = "", target] = word.split(">");
    for (const id of target === undefined ? [source] : [source, target]) {
      if (!nodes.some((node) => node.id === id)) nodes.push({ id });
    }
    if (target !== undefined) links.push({ source, target });
  }
  return { nodes, links };
}

/** Nodes of many sizes, with links to nodes shortly before them, some of them backwards: the same on every run. */
function flow(count: number, each: number, seed = 5) {
  let state = seed;
  const next = () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
  const nodes = Array.from({ length: count }, (_, i) => ({
    id: `n${i}`,
    width: 60 + Math.floor(next() * 80),
    height: 30 + Math.floor(next() * 30),
  }));
  const links: LayeredLink[] = [];
  for (let i = 1; i < count; i++) {
    for (let k = 0; k < each; k++) {
      const before = Math.max(0, i - 1 - Math.floor(next() * next() * 12));
      links.push(next() < 0.15 ? { source: i, target: before } : { source: before, target: i });
    }
  }
  return { nodes, links };
}

const boxOf = (layout: LayeredLayout, id: string) =>
  layout.nodes.find((node) => node.id === id) as LayeredBox;

/** The steps of all routes, as boxes without a width or a height. */
const stepsOf = ({ routes }: LayeredLayout) =>
  routes.flatMap((route, link) =>
    route.slice(1).map((to, i) => {
      const from = route[i] as { x: number; y: number };
      return {
        link,
        left: Math.min(from.x, to.x),
        right: Math.max(from.x, to.x),
        top: Math.min(from.y, to.y),
        bottom: Math.max(from.y, to.y),
      };
    }),
  );

/** What nobody wants to see, counted. */
function faults(layout: LayeredLayout) {
  const steps = stepsOf(layout);
  const inside = (value: number, most: number) => value >= -0.01 && value <= most + 0.01;
  return {
    slanted: steps.filter((step) => step.left !== step.right && step.top !== step.bottom).length,
    // A line that jumps by a pixel is one that should be straight.
    jumps: steps.filter((step) => step.right - step.left + step.bottom - step.top < 1).length,
    crossedNodes: steps.filter((step) =>
      layout.nodes.some(
        (node) =>
          step.right > node.x + 0.02 &&
          step.left < node.x + node.width - 0.02 &&
          step.bottom > node.y + 0.02 &&
          step.top < node.y + node.height - 0.02,
      ),
    ).length,
    overlaps: layout.nodes.filter((a, i) =>
      layout.nodes
        .slice(i + 1)
        .some(
          (b) =>
            a.x < b.x + b.width &&
            b.x < a.x + a.width &&
            a.y < b.y + b.height &&
            b.y < a.y + a.height,
        ),
    ).length,
    outside:
      layout.routes.flat().filter((p) => !inside(p.x, layout.width) || !inside(p.y, layout.height))
        .length +
      layout.nodes.filter(
        (node) =>
          !inside(node.x, layout.width - node.width) ||
          !inside(node.y, layout.height - node.height),
      ).length,
  };
}

const none = { slanted: 0, jumps: 0, crossedNodes: 0, overlaps: 0, outside: 0 };

/** How many steps of different links lie on each other for more than a pixel. */
function shared(layout: LayeredLayout) {
  const steps = stepsOf(layout);
  let count = 0;
  steps.forEach((a, i) => {
    for (const b of steps.slice(i + 1)) {
      if (a.link === b.link) continue;
      const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const along = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if ((across > 1 && along > -3) || (along > 1 && across > -3)) {
        const flatA = a.top === a.bottom;
        if (flatA === (b.top === b.bottom)) count += 1;
      }
    }
  });
  return count;
}

/** The side of a box a point is on. */
function sideOf(point: { x: number; y: number } | undefined, box: LayeredBox) {
  if (!point) return "none";
  if (point.y === box.y) return "top";
  if (Math.abs(point.y - box.y - box.height) < 0.02) return "bottom";
  if (point.x === box.x) return "left";
  return Math.abs(point.x - box.x - box.width) < 0.02 ? "right" : "none";
}

describe("layeredLayout", () => {
  it("places nothing, and one node at the corner", () => {
    expect(layeredLayout({ nodes: [], links: [] }, { nodeSize })).toEqual({
      width: 0,
      height: 0,
      nodes: [],
      routes: [],
      lanes: [],
    });
    expect(layeredLayout({ nodes: [{ id: "a" }], links: [] }, { nodeSize })).toEqual({
      width: 100,
      height: 40,
      nodes: [{ id: "a", x: 0, y: 0, width: 100, height: 40 }],
      routes: [],
      lanes: [],
    });
  });

  it("puts each step below the ones that lead to it, in one line where it can", () => {
    const layout = layeredLayout(read("a>b b>c"), { nodeSize, gapAlong: 50 });
    expect(layout.nodes.map(({ x, y }) => [x, y])).toEqual([
      [0, 0],
      [0, 90],
      [0, 180],
    ]);
    expect(layout.routes).toEqual([
      [
        { x: 50, y: 40 },
        { x: 50, y: 90 },
      ],
      [
        { x: 50, y: 130 },
        { x: 50, y: 180 },
      ],
    ]);
  });

  it("leads to the right, and to the left as its mirror image", () => {
    const graph = read("a>b a>c b>d c>d a>d d>d");
    const right = layeredLayout(graph, { nodeSize, direction: "right" });
    const left = layeredLayout(graph, { nodeSize, direction: "left" });
    expect(boxOf(right, "b").x).toBeGreaterThan(boxOf(right, "a").x + 100);
    expect(faults(right)).toEqual(none);
    expect(left.width).toBe(right.width);
    left.nodes.forEach((node, i) => {
      const twin = right.nodes[i] as LayeredBox;
      expect(node.x).toBeCloseTo(right.width - twin.x - twin.width, 1);
      expect(node.y).toBe(twin.y);
    });
    left.routes.forEach((route, i) => {
      route.forEach((point, k) => {
        expect(point.x).toBeCloseTo(right.width - (right.routes[i]?.[k]?.x ?? 0), 1);
      });
    });
  });

  it.each(["down", "right", "left"] as const)(
    "never leads a line through a node (%s)",
    (direction) => {
      for (let i = 0; i < 60; i++) {
        const layout = layeredLayout(flow(4 + (i % 40), 1 + (i % 3), i + 1), {
          nodeSize: (node) => node,
          direction,
        });
        expect(faults(layout), `graph ${i}`).toEqual(none);
      }
    },
  );

  it("keeps links apart, also two between the same steps, there and back", () => {
    for (const text of [
      "a>b a>b b>a",
      "a>x b>y a>y b>x x>m y>n x>n y>m",
      "a>b b>c c>d d>e e>f a>f a>d b>f f>a",
      "a>b a>c a>d a>e b>z c>z d>z e>z a>z",
    ]) {
      const layout = layeredLayout(read(text), { nodeSize });
      expect(shared(layout), text).toBe(0);
      expect(faults(layout), text).toEqual(none);
    }
  });

  it("draws a link that leads back in its own direction", () => {
    const graph = read("start>check check>mend mend>check check>done done>start");
    const layout = layeredLayout(graph, { nodeSize });
    // The start stays on top, though something leads back to it.
    expect(boxOf(layout, "start").y).toBe(0);
    graph.links.forEach(({ source, target }, i) => {
      const from = boxOf(layout, source as string);
      const to = boxOf(layout, target as string);
      const down = from.y < to.y;
      const route = layout.routes[i] ?? [];
      expect(sideOf(route[0], from)).toBe(down ? "bottom" : "top");
      expect(sideOf(route.at(-1), to)).toBe(down ? "top" : "bottom");
    });
  });

  it("draws loops at the side of their node, one round the other", () => {
    const layout = layeredLayout(read("a>a a>a a>b"), { nodeSize });
    const a = boxOf(layout, "a");
    const [inner = [], outer = []] = layout.routes;
    for (const loop of [inner, outer]) {
      expect(loop).toHaveLength(4);
      expect(sideOf(loop[0], a)).toBe("right");
      expect(sideOf(loop[3], a)).toBe("right");
    }
    expect(outer[1]?.x).toBeGreaterThan((inner[1]?.x ?? 0) + 6);
    expect(outer[0]?.y).toBeLessThan(inner[0]?.y ?? 0);
    // Below the round corner of a card.
    expect((outer[0]?.y ?? 0) - a.y).toBeGreaterThanOrEqual(6);
    expect(faults(layout)).toEqual(none);
  });

  it("stands parts that don't hang together side by side, and nodes without links last", () => {
    const layout = layeredLayout(read("x a>b b>c d>e y z"), { nodeSize });
    const right = (id: string) => boxOf(layout, id).x + 100;
    expect(boxOf(layout, "a").y).toBe(boxOf(layout, "d").y);
    expect(boxOf(layout, "d").x).toBeGreaterThan(right("a"));
    // Under each other, as deep as the longest part.
    expect(["x", "y", "z"].map((id) => boxOf(layout, id).x)).toEqual(
      new Array(3).fill(boxOf(layout, "x").x),
    );
    expect(boxOf(layout, "x").x).toBeGreaterThan(right("d"));
    expect(boxOf(layout, "z").y).toBe(boxOf(layout, "c").y);
  });

  it("gives each lane the nodes of its group alone, in the order asked", () => {
    const graph = read(
      "ask>price price>approve approve>order order>pack pack>ship approve>ask ship>bill x",
    );
    const groups: Record<string, string> = {
      ask: "sales",
      price: "sales",
      order: "sales",
      approve: "office",
      bill: "office",
      pack: "store",
      ship: "store",
    };
    const nodes = graph.nodes.map((node) => ({ ...node, group: groups[node.id] }));
    for (const direction of ["down", "right", "left"] as const) {
      const layout = layeredLayout(
        { nodes, links: graph.links },
        { nodeSize, direction, lanes: ["store", "sales", "empty", "office"] },
      );
      expect(layout.lanes.map((lane) => lane.id)).toEqual(["store", "sales", "office", ""]);
      expect(faults(layout)).toEqual(none);
      const across = direction === "down" ? "x" : "y";
      const long = direction === "down" ? "width" : "height";
      layout.lanes.forEach((lane, i) => {
        const before = layout.lanes[i - 1];
        if (before) expect(lane[across]).toBeGreaterThan(before[across] + before[long]);
        for (const node of layout.nodes) {
          const within =
            node.x >= lane.x - 0.02 &&
            node.y >= lane.y - 0.02 &&
            node.x + node.width <= lane.x + lane.width + 0.02 &&
            node.y + node.height <= lane.y + lane.height + 0.02;
          expect(within, `${node.id} in ${lane.id}`).toBe((groups[node.id] ?? "") === lane.id);
        }
      });
    }
  });

  it("starts and ends a link where ports say, whichever way it leads", () => {
    const graph = read("orders>customers items>orders customers>items orders>orders");
    const row = [70, 90, 50, 110];
    const layout = layeredLayout(graph, {
      nodeSize: { width: 160, height: 130 },
      direction: "right",
      ports: (_, i) => ({ source: row[i], target: 30 }),
    });
    graph.links.forEach(({ source, target }, i) => {
      const route = layout.routes[i] ?? [];
      // Within a row of the table.
      const from = (route[0]?.y ?? 0) - boxOf(layout, source as string).y;
      const to = (route.at(-1)?.y ?? 0) - boxOf(layout, target as string).y;
      expect(Math.abs(from - (row[i] as number)), `start of ${i}`).toBeLessThanOrEqual(3.01);
      expect(Math.abs(to - 30), `end of ${i}`).toBeLessThanOrEqual(3.01);
    });
    expect(faults(layout)).toEqual(none);
  });

  it("keeps links between the same rows apart, there and back", () => {
    // Both ways turn between the same two heights, so one arrives right where the other leaves.
    const heights = [292, 268];
    const layout = layeredLayout(read("orders>items items>orders"), {
      nodeSize: (node) => ({ width: 200, height: heights[node.id === "orders" ? 0 : 1] as number }),
      direction: "right",
      ports: () => ({ source: 232, target: 40 }),
    });
    expect(shared(layout)).toBe(0);
    for (const [source, target] of [
      ["orders", "items"],
      ["items", "orders"],
    ] as const) {
      const route = layout.routes[source === "orders" ? 0 : 1] ?? [];
      const start = (route[0]?.y ?? 0) - boxOf(layout, source).y;
      const end = (route.at(-1)?.y ?? 0) - boxOf(layout, target).y;
      expect(Math.abs(start - 232)).toBeLessThanOrEqual(3.01);
      expect(Math.abs(end - 40)).toBeLessThanOrEqual(3.01);
    }
  });

  it("draws loops between rows one round the other, also from a row to itself", () => {
    const ports = [
      { source: 90, target: 30 },
      { source: 60, target: 30 },
      { source: 110, target: 110 },
      { source: 60, target: undefined },
    ];
    const layout = layeredLayout(read("people>people people>people people>people people>teams"), {
      nodeSize: { width: 160, height: 130 },
      direction: "right",
      ports: (_, i) => ports[i] ?? {},
    });
    const [wide = [], narrow = [], own = []] = layout.routes;
    const out = (route: readonly { x: number }[]) => route[1]?.x ?? 0;
    expect(out(wide)).toBeGreaterThan(out(narrow) + 6);
    expect(out(narrow)).toBeGreaterThan(out(own) + 6);
    // Two lines beside each other, not one there and back.
    expect(Math.abs((own[0]?.y ?? 0) - (own[3]?.y ?? 0))).toBeGreaterThanOrEqual(5);
    // Nor on the way of the link that leaves.
    expect(out(wide)).toBeLessThan(boxOf(layout, "teams").x);
    expect(faults(layout)).toEqual(none);
  });

  it("takes links by place, and gives those to unknown nodes an empty route", () => {
    const { nodes } = read("a>b");
    const layout = layeredLayout(
      {
        nodes,
        links: [
          { source: "a", target: "nobody" },
          { source: 0, target: 1 },
          { source: 7, target: 0 },
          { source: "a", target: "b" },
        ],
      },
      { nodeSize },
    );
    expect(layout.routes.map((route) => route.length)).toEqual([0, 2, 0, 2]);
  });

  it("gives the same result twice, and changes nothing it is given", () => {
    const graph = flow(40, 2);
    const before = structuredClone(graph);
    const options = { nodeSize: (node: { width: number; height: number }) => node };
    expect(layeredLayout(graph, options)).toEqual(layeredLayout(structuredClone(graph), options));
    expect(graph).toEqual(before);
  });

  it("takes any size without breaking", () => {
    for (const value of [Number.NaN, Number.POSITIVE_INFINITY, -20, 0, 1e-6, 1e9]) {
      const layout = layeredLayout(read("a>b b>c a>c c>a b>b d"), {
        nodeSize: { width: value, height: value },
        gapAcross: value,
        gapAlong: value,
        ports: () => ({ source: value }),
      });
      const numbers = [
        layout.width,
        layout.height,
        ...layout.nodes.flatMap(({ x, y, width, height }) => [x, y, width, height]),
        ...layout.routes.flat().flatMap(({ x, y }) => [x, y]),
      ];
      expect(numbers.every(Number.isFinite), `${value}`).toBe(true);
    }
  });

  it("gives every node a box when ids repeat or are names of an object's own", () => {
    const nodes = [{ id: "a" }, { id: "a" }, { id: "__proto__" }, { id: "constructor" }];
    const layout = layeredLayout(
      { nodes, links: [{ source: "__proto__", target: "constructor" }] },
      { nodeSize },
    );
    expect(layout.nodes.map((node) => node.id)).toEqual(nodes.map((node) => node.id));
    expect(faults(layout)).toEqual(none);
  });

  it("lays out 200 nodes under 100 ms, and a chain of 5,000 without a stack too deep", () => {
    let least = Number.POSITIVE_INFINITY;
    const graph = flow(200, 2);
    for (let i = 0; i < 8 && least > 40; i++) {
      const start = performance.now();
      layeredLayout(graph, { nodeSize: (node) => node });
      least = Math.min(least, performance.now() - start);
    }
    expect(least).toBeLessThan(100);
    const nodes = Array.from({ length: 5000 }, (_, i) => ({ id: `${i}` }));
    const links = nodes.slice(1).map((_, i) => ({ source: i, target: i + 1 }));
    expect(layeredLayout({ nodes, links }, { nodeSize }).width).toBe(100);
  }, 30_000);

  it("knows the caller's nodes and links, and needs a size", () => {
    const nodes = [{ id: "a", rows: 3 }];
    const links = [{ source: "a", target: "a", column: 1 }];
    const layout = layeredLayout(
      { nodes, links },
      {
        nodeSize: (node) => {
          expectTypeOf(node).toEqualTypeOf<{ id: string; rows: number }>();
          return { width: 100, height: node.rows * 20 };
        },
        ports: (link) => ({ source: link.column * 20 }),
      },
    );
    expect(layout.nodes[0]?.height).toBe(60);
    // @ts-expect-error Without a size nothing can be placed.
    const options: LayeredLayoutOptions = { direction: "down" };
    expect(options.direction).toBe("down");
  });
});
