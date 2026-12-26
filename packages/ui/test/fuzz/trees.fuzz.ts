/** Data that hangs together: trees, runs, flows and histories. It may go round in a circle, or hang in the air. */
import * as fc from "fast-check";
import { expect, vi } from "vitest";
import { commitLanes } from "../../src/lib/commit-graph-lanes.js";
import { graph } from "../../src/lib/graph-data.js";
import { fromRows, hierarchy, pathOf } from "../../src/lib/hierarchy-data.js";
import { type LayeredBox, layeredLayout } from "../../src/lib/layered-layout.js";
import { ribbonPath, sankeyLayout } from "../../src/lib/sankey-layout.js";
import { buildTrace } from "../../src/lib/trace-tree.js";
import { flattenTree, isDescendant, moveNode, treeFromParents } from "../../src/lib/tree-data.js";
import { holds } from "./fuzz.js";

// While somebody develops, it says which rows it has cut apart.
vi.spyOn(console, "warn").mockImplementation(() => {});

/** Few of them, so that rows stand below each other, below themselves and below nobody, or are there twice. */
const id = fc.constantFrom<string>(..."abcdefgh", "", "__proto__", "constructor");
const amount = fc.oneof(
  fc.integer({ min: 1, max: 100 }),
  fc.double({ min: 0, max: 1e6, noNaN: true }),
  fc.constantFrom(null, 0, -5, Number.NaN, Number.POSITIVE_INFINITY, 1e300, 5e-324),
);
const rows = fc.array(fc.record({ id, parent: fc.option(id), value: amount }), { maxLength: 24 });
interface Row {
  id: string;
  parent: string | null;
}
const treeOf = <R extends Row>(all: readonly R[]) =>
  treeFromParents(
    all,
    (row) => row.id,
    (row) => row.parent,
  );

holds("treeFromParents keeps every row once, below its parent or at the top", [rows], (rows) => {
  const flat = flattenTree(treeOf(rows), { expanded: true });
  const kept = new Map(rows.map((row) => [row.id, rows.find((first) => first.id === row.id)]));
  expect(flat).toHaveLength(kept.size);
  for (const { id, node, parent, position, setSize } of flat) {
    expect(node.data).toBe(kept.get(id));
    expect([null, node.data.parent]).toContain(parent);
    expect(position).toBeLessThanOrEqual(setSize);
  }
});
holds(
  "moveNode moves a node with all below it, and loses none",
  [rows, id, fc.option(id), fc.integer({ min: -2, max: 9 })],
  (rows, moved, parent, index) => {
    const tree = treeOf(rows);
    const after = moveNode(tree, moved, parent, index);
    const [before, now] = [tree, after].map((all) => flattenTree(all, { expanded: true }));
    expect(now?.map(({ id }) => id).sort()).toEqual(before?.map(({ id }) => id).sort());
    if (after === tree) return;
    for (const row of now ?? []) {
      const old = before?.find(({ id }) => id === row.id);
      expect(row.parent).toBe(row.id === moved ? parent : old?.parent);
    }
    if (parent !== null) expect(isDescendant(after, moved, parent)).toBe(true);
  },
);
holds("fromRows and hierarchy keep every row, and sum each branch", [rows], (rows) => {
  const keys = { id: "id", parent: "parent", name: "id", value: "value", root: "All" } as const;
  const list = hierarchy(fromRows(rows, keys));
  expect(list).toHaveLength(rows.length + 1);
  expect(new Set(list.map(({ id }) => id)).size).toBe(list.length);
  for (const [index, record] of list.entries()) {
    expect(record.index).toBe(index);
    const sum = record.children.reduce((all, { value }) => all + value, 0);
    expect(record.value).toBeGreaterThanOrEqual(sum * (1 - 1e-9));
    // A branch is one run of the list.
    for (const below of list.slice(index, index + record.size))
      expect(pathOf(below)[record.depth]).toBe(record);
  }
});

const span = fc.record({
  id,
  parentId: fc.option(id),
  name: fc.constant("Step"),
  start: fc.oneof(
    { weight: 9, arbitrary: fc.integer({ min: 0, max: 1000 }) },
    { weight: 1, arbitrary: fc.constantFrom(Number.NaN, Number.POSITIVE_INFINITY, -1e12) },
  ),
  end: fc.option(fc.integer({ min: -10, max: 1200 })),
  status: fc.constantFrom(undefined, "running" as const, "waiting" as const, "error" as const),
});
holds(
  "buildTrace has every span once, and none that starts before its parent or ends after the trace",
  [fc.array(span, { maxLength: 24 }), fc.option(fc.integer({ min: 0, max: 1500 }))],
  (spans, now) => {
    const { roots, byId, start, end, gaps, path } = buildTrace(spans, { now: now ?? undefined });
    expect([...byId.keys()].sort()).toEqual([...new Set(spans.map(({ id }) => id))].sort());
    const whole = end - start;
    expect(whole).toBeGreaterThanOrEqual(0);
    for (const node of byId.values()) {
      const { parent, offset, length, ownTime } = node;
      expect((parent?.children ?? roots).filter((each) => each === node)).toHaveLength(1);
      expect(node.depth).toBe(parent ? parent.depth + 1 : 0);
      expect(offset).toBeGreaterThanOrEqual(parent?.offset ?? 0);
      expect(offset + length).toBeLessThanOrEqual(whole + 1e-3);
      expect(ownTime).toBeGreaterThanOrEqual(0);
      expect(ownTime).toBeLessThanOrEqual(length + 1e-3);
    }
    let last = 0;
    for (const gap of gaps) {
      expect(gap.offset).toBeGreaterThanOrEqual(last);
      expect(gap.length).toBeGreaterThan(0);
      last = gap.offset + gap.length;
    }
    expect(last).toBeLessThanOrEqual(whole + 1e-3);
    for (const id of path) expect(byId.has(id)).toBe(true);
  },
);

const links = fc.array(fc.record({ source: id, target: id, value: amount }), { maxLength: 24 });
const side = fc.integer({ min: 0, max: 900 });
/** Half a pixel, for what is rounded. */
const NEAR = 0.5;
/** Whether two boxes lie on each other by more than a rounding. */
const overlap = (a: Omit<LayeredBox, "id">, b: Omit<LayeredBox, "id">) =>
  Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > NEAR &&
  Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > NEAR;
holds(
  "sankeyLayout keeps every bar and ribbon in its box, and no bar on another",
  [
    links,
    side,
    side,
    fc.record(
      {
        orientation: fc.constantFrom("horizontal" as const, "vertical" as const),
        align: fc.constantFrom("start" as const, "spread" as const, "end" as const),
        order: fc.constantFrom("auto" as const, "data" as const),
        nodeWidth: fc.nat(40),
        nodeGap: fc.nat(40),
        passes: fc.nat(20),
      },
      { requiredKeys: [] },
    ),
  ],
  (links, width, height, options) => {
    const flow = graph(null, links, { merge: true, missingValue: 1 });
    const { nodes, ribbons } = sankeyLayout(flow, { width, height, ...options });
    expect(nodes).toHaveLength(flow.nodes.length);
    expect(ribbons).toHaveLength(flow.links.length);
    const inBox = ({ x, y }: { x: number; y: number }) =>
      x >= -NEAR && y >= -NEAR && x <= width + NEAR && y <= height + NEAR;
    for (const [i, node] of nodes.entries()) {
      expect(inBox(node) && inBox({ x: node.x + node.width, y: node.y + node.height })).toBe(true);
      for (const other of nodes.slice(i + 1)) expect(overlap(node, other)).toBe(false);
    }
    for (const ribbon of ribbons) {
      expect([ribbon.from, ribbon.to, ...(ribbon.loop ?? [])].every(inBox)).toBe(true);
      expect(ribbonPath(ribbon)).not.toMatch(/NaN|Infinity/);
    }
  },
);
holds(
  "layeredLayout puts no step on another, and every link from its step to the other with right angles",
  [
    fc.uniqueArray(id, { maxLength: 11 }),
    fc.array(fc.tuple(fc.nat(12), fc.nat(12)), { maxLength: 24 }),
    fc.constantFrom("down" as const, "right" as const, "left" as const),
    fc.constantFrom(undefined, ["one", "two"]),
    fc.array(fc.tuple(fc.integer({ min: 20, max: 200 }), fc.integer({ min: 20, max: 90 })), {
      minLength: 1,
      maxLength: 4,
    }),
  ],
  (ids, pairs, direction, lanes, sizes) => {
    const steps = ids.map((id, i) => ({ id, group: ["one", "two", "none"][i % 3], place: i }));
    const joined = pairs.map(([source, target]) => ({ source, target }));
    const picture = layeredLayout(
      { nodes: steps, links: joined },
      {
        direction,
        lanes,
        nodeSize: ({ place }) => {
          const [width = 0, height = 0] = sizes[place % sizes.length] ?? [];
          return { width, height };
        },
      },
    );
    expect(picture.nodes.map(({ id }) => id)).toEqual(ids);
    const inPicture = ({ x, y }: { x: number; y: number }) =>
      x >= -NEAR && y >= -NEAR && x <= picture.width + NEAR && y <= picture.height + NEAR;
    for (const [i, box] of picture.nodes.entries()) {
      expect(inPicture(box) && inPicture({ x: box.x + box.width, y: box.y + box.height })).toBe(
        true,
      );
      for (const other of picture.nodes.slice(i + 1)) expect(overlap(box, other)).toBe(false);
    }
    expect(picture.routes).toHaveLength(joined.length);
    for (const [i, route] of picture.routes.entries()) {
      const ends = [joined[i]?.source, joined[i]?.target].map((at) => picture.nodes[at ?? -1]);
      expect(route.length > 0).toBe(ends.every((box) => box !== undefined));
      expect(route.every(inPicture)).toBe(true);
      for (const [at, point] of route.entries()) {
        const before = route[at - 1];
        if (before) expect(before.x === point.x || before.y === point.y).toBe(true);
      }
      for (const [box, point] of [
        [ends[0], route[0]],
        [ends[1], route.at(-1)],
      ] as const) {
        if (!box || !point) continue;
        // At the edge of the step.
        const [across, along] = [
          Math.max(box.x - point.x, point.x - box.x - box.width),
          Math.max(box.y - point.y, point.y - box.y - box.height),
        ];
        expect(Math.max(across, along)).toBeLessThanOrEqual(NEAR);
      }
    }
  },
);
holds(
  "commitLanes draws lines that go on from row to row",
  [
    fc.array(fc.record({ id, parents: fc.array(id, { maxLength: 3 }) }), { maxLength: 24 }),
    fc.integer({ min: 1, max: 6 }),
  ],
  (commits, maxLanes) => {
    const all = commitLanes(commits);
    expect(all).toHaveLength(commits.length);
    for (const [i, { links }] of all.entries()) {
      const below = all[i + 1];
      if (!below) continue;
      const left = links.filter(({ part }) => part !== "in").map(({ to }) => to);
      const taken = below.links.filter(({ part }) => part !== "out").map(({ from }) => from);
      expect([...new Set(taken)].sort()).toEqual([...new Set(left)].sort());
    }
    for (const { lane, links } of commitLanes(commits, { maxLanes }))
      for (const at of [lane, ...links.flatMap(({ from, to }) => [from, to])])
        expect(at).toBeLessThan(maxLanes);
  },
);
holds(
  "a chain of thousands, also one that is closed, overflows nothing",
  [fc.integer({ min: 1, max: 4000 }), fc.boolean()],
  (length, isClosed) => {
    const chain = Array.from({ length }, (_, i) => ({
      id: String(i),
      parent: i > 0 ? String(i - 1) : isClosed ? String(length - 1) : null,
      value: 1,
    }));
    expect(flattenTree(treeOf(chain), { expanded: true })).toHaveLength(length);
    const keys = { id: "id", parent: "parent", name: "id", value: "value" } as const;
    expect(hierarchy(fromRows(chain, keys)).length).toBeGreaterThanOrEqual(length);
    const spans = chain.map(({ id, parent }) => ({ id, parentId: parent, name: id, start: 1 }));
    expect(buildTrace(spans).byId.size).toBe(length);
    const commits = chain.map(({ id, parent }) => ({
      id,
      parents: parent === null ? [] : [parent],
    }));
    expect(commitLanes(commits)).toHaveLength(length);
  },
  { runs: 20, limit: 2000 },
);
