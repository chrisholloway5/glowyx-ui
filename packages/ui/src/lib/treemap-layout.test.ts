import { describe, expect, expectTypeOf, it } from "vitest";
import { type HierarchyNode, type HierarchyRecord, hierarchy } from "./hierarchy-data.js";
import { type TreemapBox, type TreemapOptions, treemapLayout } from "./treemap-layout.js";

const leaf = (name: string, value: number): HierarchyNode => ({ name, value });
const branch = (name: string, ...children: HierarchyNode[]): HierarchyNode => ({ name, children });
const flat = (...values: number[]) => branch("All", ...values.map((v, i) => leaf(`n${i}`, v)));

/** The boxes below the node itself. */
function boxesOf(root: HierarchyNode, options: Partial<TreemapOptions> = {}) {
  const [first] = hierarchy(root) as [HierarchyRecord];
  return treemapLayout(first, { width: 600, height: 400, ...options }).filter(
    ({ level }) => level > 0,
  );
}

const area = ({ width, height }: { width: number; height: number }) => width * height;
const ratio = ({ width, height }: TreemapBox) => Math.max(width / height, height / width);
const NOISE = 1e-6;

/** The pairs of boxes at one level that share more than an edge. */
function overlaps(boxes: readonly TreemapBox[]): [string, string][] {
  const pairs: [string, string][] = [];
  boxes.forEach((a, i) => {
    for (const b of boxes.slice(i + 1)) {
      if (a.level !== b.level) continue;
      const wide = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const high = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      if (wide > NOISE && high > NOISE) pairs.push([a.id, b.id]);
    }
  });
  return pairs;
}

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

const sales = flat(6, 6, 4, 3, 2, 2, 1);
const world = branch(
  "World",
  branch("Asia", leaf("Japan", 300), leaf("India", 500), leaf("Nepal", 2), leaf("Laos", 1)),
  branch("Europe", leaf("France", 700), leaf("Spain", 200)),
  leaf("Elsewhere", 100),
);

describe("treemapLayout", () => {
  it("gives every value its area, and covers the whole without overlaps", () => {
    const boxes = boxesOf(sales);
    for (const box of boxes) expect(area(box)).toBeCloseTo((box.value / 24) * 240_000, 6);
    expect(boxes.reduce((sum, box) => sum + area(box), 0)).toBeCloseTo(240_000, 6);
    expect(overlaps(boxes)).toEqual([]);
    for (const box of boxes) {
      expect(box.x + box.width).toBeLessThanOrEqual(600 + NOISE);
      expect(box.y + box.height).toBeLessThanOrEqual(400 + NOISE);
    }
  });

  it("keeps boxes near to squares", () => {
    expect(Math.max(...boxesOf(sales).map(ratio))).toBeLessThan(3);
    const even = boxesOf(flat(...Array.from({ length: 50 }, (_, i) => 50 + i)));
    expect(Math.max(...even.map(ratio))).toBeLessThan(2);
  });

  it("starts with the node itself, over all of the room", () => {
    const [root] = hierarchy(world) as [HierarchyRecord];
    expect(treemapLayout(root, { width: 300, height: 200, header: 20 })[0]).toEqual({
      id: "/",
      node: root,
      merged: null,
      value: 1803,
      level: 0,
      parent: null,
      x: 0,
      y: 0,
      width: 300,
      height: 200,
      open: true,
      header: 0,
    });
  });

  it("puts children inside their parent, below its header", () => {
    const boxes = boxesOf(world, { header: 20, gap: 2 });
    const europe = boxes.find(({ id }) => id === "/Europe") as TreemapBox;
    const inside = boxes.filter(({ node }) => node?.parent === europe.node);
    expect(europe).toMatchObject({ open: true, header: 20 });
    expect(inside.map(({ id }) => id)).toEqual(["/Europe/France", "/Europe/Spain"]);
    expect(Math.min(...inside.map(({ y }) => y))).toBeCloseTo(europe.y + 20, 6);
    expect(Math.min(...inside.map(({ x }) => x))).toBeCloseTo(europe.x, 6);
    expect(Math.max(...inside.map(({ y, height }) => y + height))).toBeCloseTo(
      europe.y + europe.height,
      6,
    );
    expect(overlaps(boxes)).toEqual([]);
  });

  it("leaves out a header that would take more than half of the box", () => {
    const boxes = boxesOf(branch("All", branch("low", leaf("a", 1), leaf("b", 1))), {
      height: 39,
      header: 20,
    });
    expect(boxes[0]).toMatchObject({ open: true, header: 0, height: 39 });
  });

  it("keeps the gap between neighbours and none at the edges", () => {
    const boxes = boxesOf(flat(1, 1), { gap: 10 });
    expect(boxes.map(({ x, y, width, height }) => [x, y, width, height])).toEqual([
      [0, 0, 295, 400],
      [305, 0, 295, 400],
    ]);
  });

  it("stops at the levels asked for, and leaves the branches there shut", () => {
    const boxes = boxesOf(world, { levels: 1, header: 20 });
    expect(boxes.map(({ id, open, header }) => [id, open, header])).toEqual([
      ["/Europe", false, 0],
      ["/Asia", false, 0],
      ["/Elsewhere", false, 0],
    ]);
    expect(boxesOf(world, { levels: 0 })).toEqual([]);
  });

  it("lays out an opened branch as it does the root", () => {
    const europe = hierarchy(world).find(({ name }) => name === "Europe") as HierarchyRecord;
    const boxes = treemapLayout(europe, { width: 90, height: 10 });
    expect(boxes.map(({ level, width }) => [level, Math.round(width)])).toEqual([
      [0, 90],
      [1, 70],
      [1, 20],
    ]);
  });

  it("puts equal values in the order given, however the records are sorted", () => {
    const [root] = hierarchy(flat(1, 5, 1, 5), { sort: "none" }) as [HierarchyRecord];
    const boxes = treemapLayout(root, { width: 100, height: 100 });
    expect(boxes.map(({ id }) => id)).toEqual(["/", "/n1", "/n3", "/n0", "/n2"]);
    expect(root.children.map(({ name }) => name)).toEqual(["n0", "n1", "n2", "n3"]);
  });

  it("merges boxes too small to see, and keeps their sum", () => {
    const many = flat(5_000, 3_000, ...Array.from({ length: 500 }, () => 0.01));
    const boxes = boxesOf(many, { least: 4 });
    expect(boxes).toHaveLength(3);
    const rest = boxes[2] as TreemapBox;
    expect(rest).toMatchObject({ id: "///rest", node: null, open: false });
    expect(rest.parent).toBe(boxes[0]?.parent);
    expect(rest.parent?.name).toBe("All");
    expect(rest.merged).toHaveLength(500);
    expect(rest.value).toBeCloseTo(5, 9);
    expect(area(rest)).toBeCloseTo((5 / 8_005) * 240_000, 6);
  });

  it("merges until every box that is left can be seen", () => {
    const many = flat(...Array.from({ length: 300 }, (_, i) => 1_000 / (i + 1) ** 2));
    const boxes = boxesOf(many, { least: 12, gap: 2 });
    const own = boxes.filter(({ node }) => node);
    expect(own.length).toBeGreaterThan(5);
    expect(own.length).toBeLessThan(300);
    for (const { width, height } of own) expect(Math.min(width, height)).toBeGreaterThanOrEqual(12);
    const merged = boxes.find(({ node }) => !node)?.merged ?? [];
    expect(own.length + merged.length).toBe(300);
  });

  it("never merges one box alone, whose name would be lost for nothing", () => {
    const boxes = boxesOf(flat(1_000, 0.001));
    expect(boxes.map(({ id }) => id)).toEqual(["/n0", "/n1"]);
  });

  it("keeps a branch shut whose children are all too small", () => {
    const boxes = boxesOf(
      branch("All", leaf("big", 10_000), branch("small", leaf("a", 1), leaf("b", 1), leaf("c", 1))),
      { least: 10, header: 20 },
    );
    expect(boxes.map(({ id, open }) => [id, open])).toEqual([
      ["/big", false],
      ["/small", false],
    ]);
    // At the top there is no name to show instead.
    expect(boxesOf(flat(1, 1, 1), { least: 1_000 })[0]?.merged).toHaveLength(3);
  });

  it("leaves what a branch has beyond its children free", () => {
    const half = { ...flat(1, 1), value: 4 };
    const boxes = boxesOf(half, { width: 400, height: 100 });
    expect(boxes.reduce((sum, box) => sum + area(box), 0)).toBeCloseTo(20_000, 6);
    expect(Math.max(...boxes.map(({ x, width }) => x + width))).toBeCloseTo(200, 6);
  });

  it("draws no box for nothing, and one for one", () => {
    const none = [flat(), flat(0, 0), flat(-1), flat(Number.NaN), leaf("a", 0)];
    for (const root of none) {
      const [first] = hierarchy(root) as [HierarchyRecord];
      expect(treemapLayout(first, { width: 100, height: 100 })).toEqual([]);
    }
    expect(boxesOf(flat(0, 3, 0))).toMatchObject([
      { id: "/n1", x: 0, y: 0, width: 600, height: 400 },
    ]);
    const [alone] = hierarchy(leaf("a", 1)) as [HierarchyRecord];
    expect(treemapLayout(alone, { width: 10, height: 10 })).toHaveLength(1);
  });

  it("draws nothing without room", () => {
    const [root] = hierarchy(sales) as [HierarchyRecord];
    for (const size of [0, -5, Number.NaN]) {
      expect(treemapLayout(root, { width: size, height: 100 })).toEqual([]);
      expect(treemapLayout(root, { width: 100, height: size })).toEqual([]);
    }
  });

  it.each([
    ["huge", [Number.MAX_VALUE, Number.MAX_VALUE, 1e300, 1]],
    ["tiny", [5e-324, 1e-323, 2e-323]],
    ["far apart", [1e300, 1, 1e-300]],
  ])("stays inside the whole with %s numbers", (_, values) => {
    const boxes = boxesOf(flat(...values), { gap: 2, header: 10 });
    expect(boxes.length).toBeGreaterThan(0);
    for (const { x, y, width, height } of boxes) {
      for (const n of [x, y, width, height]) expect(n).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(602 + NOISE);
      expect(y + height).toBeLessThanOrEqual(402 + NOISE);
    }
  });

  it(
    "lays out 5,000 children, or 10,000 leaves in 100 branches, under 50 ms",
    () => {
      const wide = hierarchy(
        flat(...Array.from({ length: 5_000 }, (_, i) => 1 + ((i * 37) % 101))),
      );
      const deep = hierarchy(
        branch(
          "All",
          ...Array.from({ length: 100 }, (_, i) =>
            branch(`b${i}`, ...Array.from({ length: 100 }, (_, k) => leaf(`l${k}`, 1 + k))),
          ),
        ),
      );
      // Small enough that merging has to go on for some rounds.
      const steep = hierarchy(flat(...Array.from({ length: 5_000 }, (_, i) => 1 / (i + 1))));
      for (const [root] of [wide, deep, steep] as [HierarchyRecord][]) {
        const options = { width: 900, height: 500, gap: 2, header: 18, least: 4 };
        expect(under(50, () => treemapLayout(root, options))).toBe(true);
      }
    },
    SLOW,
  );

  it("says what a box stands for, so that a merged one can't be taken for a node", () => {
    const [box] = boxesOf(sales) as [TreemapBox];
    // @ts-expect-error A merged box has no node.
    expect(() => box.node.name).not.toThrow();
    if (box.node) expectTypeOf(box.merged).toEqualTypeOf<null>();
    else expectTypeOf(box.merged).toEqualTypeOf<readonly HierarchyRecord[]>();
    const [root] = hierarchy(sales) as [HierarchyRecord];
    // @ts-expect-error The height is needed too.
    expect(treemapLayout(root, { width: 1 })).toEqual([]);
  });
});
