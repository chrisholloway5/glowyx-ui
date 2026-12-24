import { describe, expect, expectTypeOf, it } from "vitest";
import { type Graph, type GraphLink, type GraphNode, graph } from "./graph-data.js";

/** The links as "from>to value", which is easier to read than numbers. */
const written = ({ nodes, links }: Graph) =>
  links.map(({ source, target, value }) => `${nodes[source]?.id}>${nodes[target]?.id} ${value}`);

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

describe("nodes", () => {
  it("come from the links in order of appearance when they are left out", () => {
    const links = [
      { source: "Salary", target: "Budget", value: 3000 },
      { source: "Budget", target: "Rent", value: 1200 },
      { source: "Budget", target: "Food", value: 600 },
    ];
    for (const nodes of [undefined, null, []]) {
      const { nodes: made, problems } = graph(nodes, links);
      expect(made.map((node) => node.name)).toEqual(["Salary", "Budget", "Rent", "Food"]);
      expect(made.every((node) => node.row === null)).toBe(true);
      expect(problems).toEqual([]);
    }
  });

  it("keep what they were given, and the id stands in for a missing or empty name", () => {
    const { nodes } = graph(
      [
        { id: "a", name: "Ada", group: "Maths", value: 4, color: "red" },
        { id: "b" },
        { id: "c", name: "", value: Number.NaN },
      ],
      [],
    );
    expect(nodes[0]).toEqual({
      id: "a",
      name: "Ada",
      group: "Maths",
      value: 4,
      color: "red",
      row: 0,
      outgoing: [],
      incoming: [],
      totalOut: 0,
      totalIn: 0,
    });
    expect(nodes[1]).toMatchObject({ name: "b", group: null, value: null, color: undefined });
    expect(nodes[2]).toMatchObject({ name: "c", value: null });
  });

  it("are made for ids that only a link knows, after the given ones, and said once", () => {
    const { nodes, links, problems } = graph(
      [{ id: "a" }],
      [
        { source: "a", target: "x", value: 1 },
        { source: "x", target: "y", value: 1 },
      ],
    );
    expect(nodes.map(({ id, name, row }) => [id, name, row])).toEqual([
      ["a", "a", 0],
      ["x", "x", null],
      ["y", "y", null],
    ]);
    expect(links).toHaveLength(2);
    expect(problems).toEqual([
      { kind: "unknown-node", row: 0, node: 1 },
      { kind: "unknown-node", row: 1, node: 2 },
    ]);
  });

  it("with the id of an earlier one don't count, and are said", () => {
    const { nodes, problems } = graph([{ id: "a", name: "First" }, { id: "b" }, { id: "a" }], []);
    expect(nodes.map((node) => node.name)).toEqual(["First", "b"]);
    expect(problems).toEqual([{ kind: "repeated-node", row: 2, node: 0 }]);
  });

  it("may be called what an object has already", () => {
    const { nodes, links } = graph(null, [
      { source: "__proto__", target: "constructor", value: 1 },
      { source: "constructor", target: "toString", value: 1 },
    ]);
    expect(nodes.map((node) => node.id)).toEqual(["__proto__", "constructor", "toString"]);
    expect(links).toHaveLength(2);
  });
});

describe("links", () => {
  it("know their ends by number, and every node its links and totals", () => {
    const { nodes, links } = graph(null, [
      { source: "a", target: "b", value: 2 },
      { source: "a", target: "c", value: 3, label: "by post" },
      { source: "b", target: "c", value: 5 },
      { source: "c", target: "c", value: 7 },
    ]);
    expect(links[1]).toEqual({ source: 0, target: 2, value: 3, label: "by post", rows: [1] });
    expect(nodes.map((n) => [n.outgoing, n.totalOut, n.incoming, n.totalIn])).toEqual([
      [[0, 1], 5, [], 0],
      [[2], 5, [0], 2],
      [[3], 7, [1, 2, 3], 15],
    ]);
  });

  it("without an amount above zero are said and not drawn, and their nodes stay", () => {
    const values = [0, -4, null, undefined, Number.NaN, Number.POSITIVE_INFINITY, 1];
    const { nodes, links, problems } = graph(
      null,
      values.map((value, i) => ({ source: "a", target: `b${i}`, value })),
    );
    expect(links.map((link) => link.rows)).toEqual([[6]]);
    expect(nodes).toHaveLength(8);
    expect(problems.map((p) => p.kind === "undrawn-link" && [p.row, p.target, p.value])).toEqual([
      [0, 1, 0],
      [1, 2, -4],
      [2, 3, null],
      [3, 4, null],
      [4, 5, null],
      [5, 6, null],
    ]);
  });

  it("without a value count as the chart says, but a zero stays a zero", () => {
    const links = [
      { source: "a", target: "b" },
      { source: "b", target: "c", value: 3 },
      { source: "c", target: "d", value: 0 },
    ];
    expect(written(graph(null, links, { missingValue: 1 }))).toEqual(["a>b 1", "b>c 3"]);
    expect(written(graph(null, links))).toEqual(["b>c 3"]);
  });

  it("stay apart when they are double, until merging sums them", () => {
    const links = [
      { source: "a", target: "b", value: 2 },
      { source: "b", target: "a", value: 10 },
      { source: "a", target: "b", value: 3, label: "again" },
      { source: "a", target: "b", value: -1 },
    ];
    expect(written(graph(null, links))).toEqual(["a>b 2", "b>a 10", "a>b 3"]);
    const merged = graph(null, links, { merge: true });
    expect(written(merged)).toEqual(["a>b 5", "b>a 10"]);
    expect(merged.links[0]).toMatchObject({ rows: [0, 2], label: "again" });
    expect(merged.nodes[0]).toMatchObject({ outgoing: [0], totalOut: 5, totalIn: 10 });
    const pairs = graph(null, links, { merge: true, directed: false });
    expect(written(pairs)).toEqual(["a>b 15"]);
    expect(pairs.links[0]?.rows).toEqual([0, 1, 2]);
  });

  it("merge in the direction that came first", () => {
    const links = [
      { source: "b", target: "a", value: 1 },
      { source: "a", target: "b", value: 2 },
    ];
    const nodes = [{ id: "a" }, { id: "b" }];
    expect(written(graph(nodes, links, { merge: true, directed: false }))).toEqual(["b>a 3"]);
  });
});

it("makes nothing of nothing", () => {
  expect(graph(undefined, [])).toEqual({ nodes: [], links: [], problems: [] });
});

it("only reads the caller's objects, frozen or not", () => {
  const nodes = [{ id: "a" }, { id: "b" }];
  const links = [
    { source: "a", target: "b", value: 1 },
    { source: "a", target: "b", value: 2 },
    { source: "a", target: "z", value: 2 },
  ];
  const before = JSON.stringify([nodes, links]);
  graph(deepFreeze(nodes), deepFreeze(links), { merge: true });
  expect(JSON.stringify([nodes, links])).toBe(before);
});

it("keeps totals finite for the largest numbers and above zero for the smallest", () => {
  const huge = graph(null, [
    { source: "a", target: "b", value: Number.MAX_VALUE },
    { source: "a", target: "b", value: Number.MAX_VALUE },
  ]);
  expect(huge.nodes[0]?.totalOut).toBe(Number.MAX_VALUE);
  const tiny = graph(null, [{ source: "a", target: "b", value: Number.MIN_VALUE }]);
  expect(tiny.nodes[1]?.totalIn).toBe(Number.MIN_VALUE);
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

it("takes 20,000 links between 2,000 nodes in a few milliseconds", () => {
  const links = Array.from({ length: 20_000 }, (_, i) => ({
    source: `n${i % 2000}`,
    target: `n${(i * 7 + 1) % 2000}`,
    value: (i % 9) + 1,
  }));
  // About 4 ms on a quiet machine. The limit only catches work that grows with the square.
  expect(quickest(() => graph(null, links, { merge: true }))).toBeLessThan(250);
  expect(graph(null, links, { merge: true }).nodes).toHaveLength(2000);
});

it("refuses what can't be right before it runs", () => {
  expectTypeOf<{ id: number }>().not.toExtend<GraphNode>();
  expectTypeOf<{ source: string }>().not.toExtend<GraphLink>();
  expectTypeOf<{ source: string; target: string; value: string }>().not.toExtend<GraphLink>();
  // A chart's own fields may ride along, as `kind` does on the steps of a flow.
  expectTypeOf<{ id: string; kind: "step" }>().toExtend<GraphNode>();
});
