import { describe, expect, it } from "vitest";
import { type HierarchyNode, type HierarchyRecord, hierarchy } from "./hierarchy-data.js";
import {
  type TreeDirection,
  type TreeLayout,
  type TreeLayoutOptions,
  type TreePlace,
  treeLayout,
} from "./tree-layout.js";

const node = (name: string, ...children: HierarchyNode[]): HierarchyNode =>
  children.length > 0 ? { name, children } : { name };

const plain: TreeLayoutOptions = {
  nodeSize: () => ({ width: 40, height: 20 }),
  gapAcross: 10,
  gapAlong: 30,
};

function layoutOf(root: HierarchyNode, options: Partial<TreeLayoutOptions> = {}): TreeLayout {
  const [first] = hierarchy(root, { sort: "none" }) as [HierarchyRecord];
  return treeLayout(first, { ...plain, ...options });
}
const place = (layout: TreeLayout, name: string) =>
  layout.places.find((one) => one.node.name === name) as TreePlace;
const middle = ({ x, y, width, height }: TreePlace) => ({ x: x + width / 2, y: y + height / 2 });

/** The pairs of boxes nearer to each other than a hair less than nothing. */
function overlaps(places: readonly TreePlace[]): [string, string][] {
  const pairs: [string, string][] = [];
  places.forEach((a, i) => {
    for (const b of places.slice(i + 1)) {
      const wide = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const high = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      if (wide > 0.01 && high > 0.01) pairs.push([a.id, b.id]);
    }
  });
  return pairs;
}

/** A small seeded generator, so the random trees are the same on every run. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A tree of `count` nodes, each below a random earlier one. */
function randomTree(count: number, seed: number): HierarchyNode {
  const random = seeded(seed);
  const nodes = [{ name: "0", children: [] as HierarchyNode[] }];
  for (let i = 1; i < count; i++) {
    const next = { name: String(i), children: [] as HierarchyNode[] };
    nodes[Math.floor(random() * Math.min(i, 40)) + Math.max(0, i - 40)]?.children.push(next);
    nodes.push(next);
  }
  return nodes[0] as HierarchyNode;
}

/** A size that differs from node to node but not from call to call. */
const mixed: TreeLayoutOptions["nodeSize"] = ({ name }) => {
  const random = seeded(Number(name) + 1);
  return { width: 10 + random() * 150, height: 10 + random() * 60 };
};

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

const product = node(
  "Bike",
  node("Frame", node("Fork"), node("Seat post")),
  node("Wheels", node("Rims"), node("Tyres"), node("Hubs", node("Axles"))),
  node("Bell"),
);

describe("treeLayout", () => {
  it("grows to the right, each level at one line and parents beside the middle of their children", () => {
    const layout = layoutOf(product);
    expect(["Bike", "Frame", "Bell", "Fork", "Axles"].map((name) => place(layout, name).x)).toEqual(
      [0, 70, 70, 140, 210],
    );
    expect(layout.width).toBe(250);
    const rims = middle(place(layout, "Rims")).y;
    const hubs = middle(place(layout, "Hubs")).y;
    expect(middle(place(layout, "Wheels")).y).toBeCloseTo((rims + hubs) / 2, 2);
    expect(Math.min(...layout.places.map(({ y }) => y))).toBe(0);
    expect(Math.max(...layout.places.map(({ y }) => y + 20))).toBe(layout.height);
  });

  it("grows down with the two sides changed over", () => {
    const right = layoutOf(product);
    const down = layoutOf(product, {
      direction: "down",
      nodeSize: () => ({ width: 20, height: 40 }),
    });
    expect(down.places.map(({ x, y }) => [y, x])).toEqual(right.places.map(({ x, y }) => [x, y]));
    expect([down.width, down.height]).toEqual([right.height, right.width]);
  });

  it("gives a level the length of its longest node", () => {
    const layout = layoutOf(node("a", node("long", node("c")), node("d", node("e"))), {
      nodeSize: ({ name }) => ({ width: name === "long" ? 200 : 40, height: 20 }),
    });
    expect(place(layout, "d").x).toBe(70);
    expect(place(layout, "e").x).toBe(300);
  });

  const directions: TreeDirection[] = ["right", "down", "both", "radial"];
  const cases = directions.flatMap((direction) =>
    (["tidy", "leaves"] as const).map((align) => [direction, align] as const),
  );
  it.each(cases)("has no overlap with mixed sizes: %s, %s", (direction, align) => {
    for (let seed = 1; seed <= 8; seed++) {
      const layout = layoutOf(randomTree(20 * seed, seed), { direction, align, nodeSize: mixed });
      expect(layout.places).toHaveLength(20 * seed);
      expect(overlaps(layout.places)).toEqual([]);
      for (const { x, y, width, height } of layout.places) {
        expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
        expect(x + width).toBeLessThanOrEqual(layout.width + 0.002);
        expect(y + height).toBeLessThanOrEqual(layout.height + 0.002);
      }
    }
  });

  it("keeps the gap between neighbours of a level, cousins too", () => {
    const layout = layoutOf(randomTree(120, 5), { nodeSize: mixed });
    const levels = new Map<number, TreePlace[]>();
    for (const one of layout.places) {
      levels.set(one.node.depth, [...(levels.get(one.node.depth) ?? []), one]);
    }
    let nearest = Number.POSITIVE_INFINITY;
    for (const level of levels.values()) {
      for (let i = 1; i < level.length; i++) {
        const above = level[i - 1] as TreePlace;
        nearest = Math.min(nearest, (level[i] as TreePlace).y - above.y - above.height);
      }
    }
    expect(nearest).toBeCloseTo(10, 2);
  });

  it("mirrors a mirrored tree", () => {
    const mirror = ({ name, children }: HierarchyNode): HierarchyNode =>
      node(name, ...(children ?? []).map(mirror).reverse());
    const tree = randomTree(80, 9);
    const layout = layoutOf(tree, { nodeSize: mixed });
    const mirrored = layoutOf(mirror(tree), { nodeSize: mixed });
    expect(mirrored.height).toBeCloseTo(layout.height, 2);
    for (const { node: record, x, y, height } of layout.places) {
      const other = place(mirrored, record.name);
      expect(other.x).toBe(x);
      expect(other.y).toBeCloseTo(layout.height - y - height, 2);
    }
  });

  it("draws equal branches equally, wherever they are", () => {
    const wing = () => node("wing", node("a", node("c"), node("d")), node("b"));
    const layout = layoutOf(
      node("top", wing(), node("deep", wing(), node("e")), node("f"), wing()),
      { align: "tidy" },
    );
    const shapes = layout.places
      .filter((one) => one.node.name === "wing")
      .map((wingPlace) =>
        layout.places
          .slice(wingPlace.node.index, wingPlace.node.index + wingPlace.node.size)
          .map(({ x, y }) => [
            Math.round(x - wingPlace.x),
            Math.round((y - wingPlace.y) * 100) / 100,
          ]),
      );
    expect(shapes).toHaveLength(3);
    expect(shapes[1]).toEqual(shapes[0]);
    expect(shapes[2]).toEqual(shapes[0]);
  });

  it("puts a small branch between two large ones in the middle", () => {
    const large = (name: string) => node(name, node("x"), node("x"), node("x"), node("x"));
    const layout = layoutOf(node("top", large("one"), node("small"), large("two")));
    expect(place(layout, "small").y).toBeCloseTo(place(layout, "top").y, 2);
  });

  it("lines up the leaves, and keeps the way to them free", () => {
    const layout = layoutOf(product, { align: "leaves" });
    const leaves = layout.places.filter((one) => one.node.children.length === 0);
    expect(new Set(leaves.map(({ x }) => x))).toEqual(new Set([210]));
    expect(place(layout, "Hubs").x).toBe(140);
    // The line to the bell runs at its height, below everything of the wheels.
    const wheels = layout.places.filter((one) => one.node.id.startsWith("/Wheels"));
    expect(Math.max(...wheels.map(({ y, height }) => y + height))).toBeLessThan(
      place(layout, "Bell").y,
    );
    // Also where the node beside the line is far larger than the leaves.
    const wide = layoutOf(node("a", node("leaf"), node("b", node("wide", node("c")))), {
      align: "leaves",
      nodeSize: ({ name }) => ({ width: 40, height: name === "wide" ? 200 : 20 }),
    });
    expect(middle(place(wide, "leaf")).y).toBeLessThan(place(wide, "wide").y);
  });

  it("spreads to both sides: the first half to the right, the rest to the left", () => {
    const layout = layoutOf(product, { direction: "both" });
    const top = place(layout, "Bike");
    expect(place(layout, "Frame").x).toBe(top.x + 70);
    expect(place(layout, "Wheels").x).toBe(top.x + 70);
    expect(place(layout, "Axles").x).toBe(top.x + 210);
    expect(place(layout, "Bell").x).toBe(top.x - 70);
    // On the left, a level ends at one line.
    const names = layoutOf(node("a", node("b"), node("long"), node("short")), {
      direction: "both",
      nodeSize: ({ name }) => ({ width: name === "long" ? 90 : 40, height: 20 }),
    });
    expect(place(names, "a").x - place(names, "short").x - 40).toBe(30);
    const sides = layoutOf(node("a", node("b"), node("c"), node("long"), node("short")), {
      direction: "both",
      nodeSize: ({ name }) => ({ width: name === "long" ? 90 : 40, height: 20 }),
    });
    expect(place(sides, "long").x + 90).toBe(place(sides, "short").x + 40);
  });

  it("goes round clockwise from the top in rings", () => {
    const layout = layoutOf(node("o", node("n"), node("e"), node("s"), node("w")), {
      direction: "radial",
    });
    const o = middle(place(layout, "o"));
    const from = (name: string) => {
      const { x, y } = middle(place(layout, name));
      return [Math.sign(Math.round(x - o.x)), Math.sign(Math.round(y - o.y))].map((n) => n + 0);
    };
    expect([from("n"), from("e"), from("s"), from("w")]).toEqual([
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ]);
    const distances = ["n", "e", "s", "w"].map((name) => {
      const { x, y } = middle(place(layout, name));
      return Math.round(Math.hypot(x - o.x, y - o.y));
    });
    expect(new Set(distances).size).toBe(1);
  });

  it.each(directions)("says where each line comes from: %s", (direction) => {
    const { places } = layoutOf(product, { direction });
    const lines = places.map((one) => [one.parent?.node, one.node.parent ?? undefined]);
    for (const [from, parent] of lines) expect(from).toBe(parent);
    for (const { parent } of places.slice(1)) expect(places).toContain(parent);
    // A branch drawn by itself has no line that leads out of the drawing.
    const wheels = hierarchy(product).find(({ name }) => name === "Wheels") as HierarchyRecord;
    expect(treeLayout(wheels, { ...plain, direction }).places[0]?.parent).toBeNull();
  });

  it("leaves out what is below a closed node", () => {
    const layout = layoutOf(product, { isOpen: ({ name }) => name !== "Wheels" });
    expect(layout.places.map((one) => one.node.name)).toEqual([
      "Bike",
      "Frame",
      "Fork",
      "Seat post",
      "Wheels",
      "Bell",
    ]);
    expect(layoutOf(product, { isOpen: () => false }).places).toHaveLength(1);
  });

  it.each(directions)("draws a node alone, and a chain: %s", (direction) => {
    const alone = layoutOf(node("a"), { direction });
    expect(alone).toMatchObject({ width: 40, height: 20, places: [{ id: "/", x: 0, y: 0 }] });
    const chain = layoutOf(node("a", node("b", node("c"))), { direction });
    expect(overlaps(chain.places)).toEqual([]);
    if (direction === "radial") expect(place(chain, "c").y).toBe(0);
    else if (direction === "down") expect([chain.width, chain.height]).toEqual([40, 120]);
    else expect([chain.width, chain.height]).toEqual([180, 20]);
  });

  it.each(directions)("takes nodes without a size, and sizes that aren't any: %s", (direction) => {
    for (const size of [0, -4, Number.NaN, Number.POSITIVE_INFINITY]) {
      for (const gap of [0, 10]) {
        const layout = layoutOf(product, {
          direction,
          nodeSize: () => ({ width: size, height: size }),
          gapAcross: gap,
          gapAlong: gap,
        });
        for (const one of [layout, ...layout.places]) {
          expect(Number.isFinite(one.width + one.height)).toBe(true);
        }
        for (const { x, y } of layout.places) expect(Number.isFinite(x + y)).toBe(true);
      }
    }
  });

  it(
    "places 5,000 nodes under 50 ms, and goes down 10,000 levels",
    () => {
      const [wide] = hierarchy(randomTree(5_000, 2), { sort: "none" }) as [HierarchyRecord];
      // A chain with a leaf at every level, where a slower method takes the square of the steps.
      let comb = node("n");
      for (let i = 0; i < 5_000; i++) comb = node("n", comb, node("leaf"));
      let chain = node("n");
      for (let i = 0; i < 10_000; i++) chain = node("n", chain);
      for (const direction of directions) {
        for (const root of [wide, hierarchy(comb)[0], hierarchy(chain)[0]] as HierarchyRecord[]) {
          expect(treeLayout(root, { ...plain, direction }).places).toHaveLength(root.size);
          expect(under(50, () => treeLayout(root, { ...plain, direction }))).toBe(true);
        }
      }
    },
    SLOW,
  );

  it("needs a size and the gaps", () => {
    const [root] = hierarchy(product) as [HierarchyRecord];
    // @ts-expect-error Boxes of an unknown size can't be kept apart.
    expect(() => treeLayout(root, { gapAcross: 1, gapAlong: 1 })).toThrow();
    // @ts-expect-error There is no such direction.
    treeLayout(root, { ...plain, direction: "left" });
  });
});
