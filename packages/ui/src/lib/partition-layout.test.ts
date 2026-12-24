import { describe, expect, it } from "vitest";
import { type HierarchyNode, type HierarchyRecord, hierarchy } from "./hierarchy-data.js";
import { type PartitionOptions, type PartitionSpan, partitionLayout } from "./partition-layout.js";

const leaf = (name: string, value: number): HierarchyNode => ({ name, value });
const branch = (name: string, ...children: HierarchyNode[]): HierarchyNode => ({ name, children });
const flat = (...values: number[]) => branch("All", ...values.map((v, i) => leaf(`n${i}`, v)));

function spansOf(root: HierarchyNode, options?: PartitionOptions, sort?: "none") {
  const [first] = hierarchy(root, { sort }) as [HierarchyRecord];
  return partitionLayout(first, options);
}
const short = (spans: readonly PartitionSpan[]) =>
  spans.map(({ id, level, start, end }) => [id, level, noiseless(start), noiseless(end)]);
/** Without what adding fractions leaves behind. */
const noiseless = (n: number) => Math.round(n * 1e9) / 1e9;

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

const home = branch(
  "Home",
  branch("Kitchen", leaf("Food", 30), leaf("Pans", 10)),
  branch("Garden", leaf("Seeds", 40)),
  leaf("Rent", 20),
);

describe("partitionLayout", () => {
  it("divides each level, from the parent's start", () => {
    expect(short(spansOf(home, { to: 100 }))).toEqual([
      ["/", 0, 0, 100],
      ["/Kitchen", 1, 0, 40],
      ["/Kitchen/Food", 2, 0, 30],
      ["/Kitchen/Pans", 2, 30, 40],
      ["/Garden", 1, 40, 80],
      ["/Garden/Seeds", 2, 40, 80],
      ["/Rent", 1, 80, 100],
    ]);
  });

  it("gives shares of 1 when nothing is said, and any other range, backwards too", () => {
    expect(short(spansOf(flat(3, 1)))).toEqual([
      ["/", 0, 0, 1],
      ["/n0", 1, 0, 0.75],
      ["/n1", 1, 0.75, 1],
    ]);
    expect(short(spansOf(flat(3, 1), { from: 100, to: 20, least: 5 }))).toEqual([
      ["/", 0, 100, 20],
      ["/n0", 1, 100, 40],
      ["/n1", 1, 40, 20],
    ]);
  });

  it("stops at the levels asked for", () => {
    expect(spansOf(home, { levels: 1 }).map(({ id }) => id)).toEqual([
      "/",
      "/Kitchen",
      "/Garden",
      "/Rent",
    ]);
    expect(spansOf(home, { levels: 0 })).toHaveLength(1);
  });

  it("says where there is more than it shows, and what every mark is a part of", () => {
    const spans = spansOf(home, { levels: 1, to: 100 });
    const more = spans.filter(({ node, open }) => !open && node && node.children.length > 0);
    expect(more.map(({ id }) => id)).toEqual(["/Kitchen", "/Garden"]);
    expect(spans[0]).toMatchObject({ parent: null, open: true });
    const crumbs = spansOf(branch("All", leaf("big", 98), flat(1, 1)), { to: 100, least: 1.5 });
    const rest = crumbs[crumbs.length - 1];
    expect(rest).toMatchObject({ id: "/All//rest", level: 2, open: false });
    expect(rest?.parent).toBe(crumbs[2]?.node);
    // A branch that was opened still knows what it is a part of.
    const kitchen = crumbs[2]?.node as HierarchyRecord;
    expect(partitionLayout(kitchen)[0]?.parent?.id).toBe("/");
  });

  it("starts at the branch that is open", () => {
    const kitchen = hierarchy(home).find(({ name }) => name === "Kitchen") as HierarchyRecord;
    expect(short(partitionLayout(kitchen, { to: 40 }))).toEqual([
      ["/Kitchen", 0, 0, 40],
      ["/Kitchen/Food", 1, 0, 30],
      ["/Kitchen/Pans", 1, 30, 40],
    ]);
  });

  it("leaves the rest of a branch empty at its end", () => {
    const [, first, last] = spansOf({ ...flat(2, 1), value: 4 });
    expect([first?.start, last?.end]).toEqual([0, 0.75]);
  });

  it("never lets children pass their parent's end, nor leave a gap between them", () => {
    // Thirds and tenths, which numbers can't hold exactly.
    const deep = branch(
      "All",
      ...[0.1, 0.2, 0.3, 1 / 3, 0.7].map((value, i) =>
        branch(`b${i}`, ...Array.from({ length: 7 }, (_, k) => leaf(`l${k}`, value / 7))),
      ),
    );
    const spans = spansOf(deep, { from: 0.1, to: Math.PI * 2 });
    const byId = new Map(spans.map((span) => [span.id, span]));
    const ends = new Map<string, number>();
    for (const { node, start, end } of spans) {
      if (!node?.parent) continue;
      const parent = byId.get(node.parent.id) as PartitionSpan;
      expect(end).toBeLessThanOrEqual(parent.end);
      expect(start).toBe(ends.get(parent.id) ?? parent.start);
      ends.set(parent.id, end);
    }
    for (const [id, end] of ends) expect(end).toBeCloseTo(byId.get(id)?.end as number, 12);
  });

  it("merges the smallest and keeps their sum and their length", () => {
    const spans = spansOf(flat(60, 38, 1, 0.5, 0.5), { to: 100, least: 2 });
    expect(spans).toHaveLength(4);
    expect(spans[3]).toMatchObject({ id: "///rest", node: null, value: 2, start: 98, end: 100 });
    expect(spans[3]?.merged?.map(({ name }) => name)).toEqual(["n2", "n3", "n4"]);
  });

  it("merges neighbours only, each run into a mark of its own, and none alone", () => {
    const spans = spansOf(flat(1, 1, 40, 1, 40, 1, 1, 15), { to: 100, least: 2 }, "none");
    expect(short(spans)).toEqual([
      ["/", 0, 0, 100],
      ["///rest", 1, 0, 2],
      ["/n2", 1, 2, 42],
      ["/n3", 1, 42, 43],
      ["/n4", 1, 43, 83],
      ["///rest2", 1, 83, 85],
      ["/n7", 1, 85, 100],
    ]);
  });

  it("gives nothing inside a part that is too short itself", () => {
    const thin = branch("All", leaf("big", 999), branch("thin", branch("a", leaf("b", 1))));
    expect(spansOf(thin, { to: 100, least: 1 }).map(({ id }) => id)).toEqual([
      "/",
      "/big",
      "/thin",
    ]);
  });

  it("gives no part to nothing", () => {
    for (const root of [flat(), flat(0, 0), flat(-1, Number.NaN), leaf("a", 0)]) {
      expect(spansOf(root)).toEqual([]);
    }
    expect(spansOf(flat(-3, 5, 0)).map(({ id }) => id)).toEqual(["/", "/n1"]);
    expect(spansOf(leaf("a", 3))).toHaveLength(1);
  });

  it("divides equal values equally", () => {
    const lengths = spansOf(flat(1, 1, 1, 1), { to: 80 })
      .slice(1)
      .map(({ start, end }) => end - start);
    expect(lengths).toEqual([20, 20, 20, 20]);
  });

  it.each([
    ["huge", [Number.MAX_VALUE, Number.MAX_VALUE, 1]],
    ["tiny", [5e-324, 5e-324]],
    ["far apart", [1e300, 1e-300]],
  ])("stays in the range with %s numbers", (_, values) => {
    for (const { start, end } of spansOf(flat(...values), { to: 100 })) {
      expect(start).toBeGreaterThanOrEqual(0);
      expect(end).toBeGreaterThanOrEqual(start);
      expect(end).toBeLessThanOrEqual(100);
    }
  });

  it(
    "divides 50,000 nodes, or a chain of 10,000 levels, under 100 ms",
    () => {
      const calls = (depth: number): HierarchyNode =>
        branch(
          `f${depth}`,
          ...(depth === 0
            ? Array.from({ length: 49 }, (_, i) => leaf(`l${i}`, i + 1))
            : Array.from({ length: 10 }, () => calls(depth - 1))),
        );
      let chain = leaf("n", 1);
      for (let i = 0; i < 10_000; i++) chain = branch("n", chain);
      for (const root of [calls(3), chain]) {
        const [first] = hierarchy(root) as [HierarchyRecord];
        expect(first.size).toBeGreaterThan(10_000);
        expect(partitionLayout(first)).toHaveLength(first.size);
        expect(under(100, () => partitionLayout(first, { to: 1_000 }))).toBe(true);
      }
    },
    SLOW,
  );
});
