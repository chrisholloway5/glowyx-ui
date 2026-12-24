import { describe, expect, it } from "vitest";
import { type Graph, type GraphLink, graph } from "./graph-data.js";
import {
  ribbonPath,
  type SankeyLayout,
  type SankeyOptions,
  type SankeyRibbon,
  sankeyLayout,
} from "./sankey-layout.js";

/** Whole numbers below `below`, the same on every run and machine. */
function seeded(seed: number): (below: number) => number {
  let state = seed;
  return (below) => {
    state = (state * 48_271) % 2_147_483_647;
    return state % below;
  };
}

const flow = (text: string): GraphLink[] =>
  text.split(", ").map((link) => {
    const [ends = "", value] = link.split(" ");
    const [source = "", target = ""] = ends.split(">");
    return { source, target, value: Number(value) };
  });

/** Links from each stage to the next, with values from 1 to 40. */
function stages(count: number, perStage: number, linksPerNode: number, seed = 7): GraphLink[] {
  const random = seeded(seed);
  return Array.from({ length: (count - 1) * perStage * linksPerNode }, (_, i) => {
    const stage = Math.floor(i / (perStage * linksPerNode));
    return {
      source: `${stage}-${i % perStage}`,
      target: `${stage + 1}-${random(perStage)}`,
      value: 1 + random(40),
    };
  });
}

const budget = flow("pay>budget 3000, gift>budget 200, budget>rent 1200, budget>food 700");
const returns = flow(
  "maker>stock 900, stock>shop 600, stock>web 450, shop>home 560, web>home 440, home>back 150, back>stock 110, back>waste 40, web>web 20, shop>stock 40",
);
const box: SankeyOptions = { width: 600, height: 300 };
const EDGE = 1e-6;

/** Every number in a path. */
const numbersIn = (path: string) => (path.match(/-?[\d.]+(e[-+]?\d+)?/g) ?? []).map(Number);

const byId = ({ nodes }: Graph, layout: SankeyLayout) =>
  Object.fromEntries(nodes.map((node, i) => [node.id, layout.nodes[i]]));

/** What holds for every picture: finite, inside the box, nothing on top of another, ribbons on their nodes. */
function expectSound(data: Graph, layout: SankeyLayout, { width, height }: SankeyOptions) {
  const wrong: string[] = [];
  const inside = (x: number, y: number) =>
    x >= -EDGE && y >= -EDGE && x <= width + EDGE && y <= height + EDGE;
  layout.nodes.forEach((node, i) => {
    if (!inside(node.x, node.y) || !inside(node.x + node.width, node.y + node.height)) {
      wrong.push(`node ${i} leaves the box`);
    }
  });
  const vertical = layout.ribbons[0]?.vertical ?? false;
  const start = (i: number) => layout.nodes[i]?.[vertical ? "x" : "y"] as number;
  const thickness = (i: number) => layout.nodes[i]?.[vertical ? "width" : "height"] as number;
  const columns = new Map<number, number[]>();
  layout.nodes.forEach(({ column }, i) => {
    columns.set(column, [...(columns.get(column) ?? []), i]);
  });
  for (const column of columns.values()) {
    column.sort((a, b) => start(a) - start(b));
    column.slice(1).forEach((node, i) => {
      const above = column[i] as number;
      if (start(above) + thickness(above) > start(node) + EDGE) {
        wrong.push(`${above} is on ${node}`);
      }
    });
  }
  data.nodes.forEach((node, i) => {
    for (const [list, end] of [
      [node.outgoing, "from"],
      [node.incoming, "to"],
    ] as const) {
      const ribbons = list
        .map((link) => layout.ribbons[link] as SankeyRibbon)
        .sort((a, b) => a[end][vertical ? "x" : "y"] - b[end][vertical ? "x" : "y"]);
      // They lie edge to edge from the node's start, so together they are as thick as their amounts.
      let at = start(i);
      for (const ribbon of ribbons) {
        if (Math.abs(ribbon[end][vertical ? "x" : "y"] - ribbon.width / 2 - at) > EDGE) {
          wrong.push(`a ribbon is off its place on ${i}`);
        }
        at += ribbon.width;
      }
      if (at > start(i) + thickness(i) + EDGE) wrong.push(`the ribbons are thicker than ${i}`);
    }
  });
  data.links.forEach(({ source, target }, i) => {
    const ribbon = layout.ribbons[i] as SankeyRibbon;
    const forward =
      (layout.nodes[source]?.column as number) < (layout.nodes[target]?.column as number);
    if (forward !== (ribbon.loop === null)) wrong.push(`link ${i} runs the wrong way`);
    const half = ribbon.width / 2;
    for (const { x, y } of ribbon.loop ?? []) {
      if (!inside(x - half, y - half) || !inside(x + half, y + half)) {
        wrong.push(`the way back ${i} leaves the box`);
      }
    }
    if (!numbersIn(ribbonPath(ribbon)).every(Number.isFinite) || ribbonPath(ribbon).includes("N")) {
      wrong.push(`the path of ${i} isn't one`);
    }
  });
  expect(wrong).toEqual([]);
}

function lay(links: readonly GraphLink[], options: SankeyOptions = box, nodes?: { id: string }[]) {
  const data = graph(nodes, links);
  const layout = sankeyLayout(data, options);
  expectSound(data, layout, options);
  return { data, layout, at: byId(data, layout) };
}

describe("the columns", () => {
  const long = flow("a>b 1, b>c 1, c>d 1, a>x 1, y>d 1");

  it.each([
    ["start", { a: 0, b: 1, c: 2, d: 3, x: 1, y: 0 }],
    ["spread", { a: 0, b: 1, c: 2, d: 3, x: 3, y: 0 }],
    ["end", { a: 0, b: 1, c: 2, d: 3, x: 3, y: 2 }],
  ] as const)("follow the longest way, aligned to %s", (align, columns) => {
    const { at } = lay(long, { ...box, align });
    expect(Object.fromEntries(Object.entries(at).map(([id, node]) => [id, node?.column]))).toEqual(
      columns,
    );
  });

  it("start at the box's one end, stop at the other and stand evenly", () => {
    const { layout } = lay(long);
    expect(layout.columns).toEqual([0, 196, 392, 588]);
    expect(layout.nodes[3]).toMatchObject({ x: 588, width: 12 });
  });

  it.each(["start", "spread", "end"] as const)(
    "hold a node without links in the first, below the rest, aligned to %s",
    (align) => {
      const nodes = [{ id: "alone" }, { id: "a" }, { id: "b" }];
      const { at } = lay(flow("a>b 5"), { ...box, align }, nodes);
      expect(at.alone).toMatchObject({ column: 0, height: 1, value: 0 });
      expect(at.alone?.y).toBeGreaterThan(at.a?.y as number);
    },
  );
});

describe("the sizes", () => {
  it("are in proportion and fill the fullest column", () => {
    const { at, layout } = lay(budget, { ...box, nodeGap: 20 });
    // pay and gift share 300 less one gap.
    expect(at.pay?.height).toBeCloseTo((280 * 3000) / 3200, 6);
    expect(at.budget?.height).toBeCloseTo(280, 6);
    expect(at.budget?.value).toBe(3200);
    expect(layout.ribbons.map((ribbon) => ribbon.width / (280 / 3200))).toEqual(
      [3000, 200, 1200, 700].map((value) => expect.closeTo(value, 6)),
    );
  });

  it("leave an open end where more arrives than leaves", () => {
    const { at, layout } = lay(budget);
    const out = (layout.ribbons[2]?.width ?? 0) + (layout.ribbons[3]?.width ?? 0);
    expect(out / (at.budget?.height ?? 1)).toBeCloseTo(1900 / 3200, 6);
  });

  it("are at least 1 px, and the node grows with its ribbons", () => {
    const small = Array.from({ length: 30 }, (_, i) => ({
      source: "small",
      target: `t${i}`,
      value: 0.001,
    }));
    const { at, layout } = lay([{ source: "big", target: "t", value: 1e6 }, ...small]);
    expect(layout.ribbons[1]?.width).toBe(1);
    expect(at.small?.height).toBe(30);
    expect(at.big?.height).toBeGreaterThan(100);
  });

  it("shrink the gaps before the nodes: 40 in one column", () => {
    const { layout } = lay(
      Array.from({ length: 40 }, (_, i) => ({ source: "all", target: `t${i}`, value: 10 })),
    );
    // Gaps of 12 would take 468 of 300. They get a third of it, and the nodes the rest.
    expect(layout.nodes[1]?.height).toBeCloseTo(200 / 40, 6);
  });

  it("still fit when a column has more nodes than pixels", () => {
    const { layout } = lay(
      Array.from({ length: 1000 }, (_, i) => ({ source: "all", target: `t${i}`, value: i + 1 })),
    );
    expect(layout.nodes[1000]?.height).toBeGreaterThan(layout.nodes[1]?.height as number);
  });

  it("shrink the bars when there are more columns than room", () => {
    const { layout } = lay(
      Array.from({ length: 200 }, (_, i) => ({ source: `${i}`, target: `${i + 1}`, value: 1 })),
    );
    expect(layout.nodes[0]?.width).toBeCloseTo(600 / 2 / 201, 6);
  });
});

describe("a cycle", () => {
  it("returns, and the link that closes it runs back past the last node", () => {
    const { data, layout, at } = lay(returns);
    const back = data.links.flatMap((link, i) =>
      layout.ribbons[i]?.loop
        ? [`${data.nodes[link.source]?.id}>${data.nodes[link.target]?.id}`]
        : [],
    );
    expect(back).toEqual(["back>stock", "web>web", "shop>stock"]);
    expect(at.maker?.column).toBe(0);
    expect(at.waste?.column).toBe(5);
    const lowest = Math.max(...layout.nodes.map((node) => node.y + node.height));
    for (const { loop, width } of layout.ribbons) {
      if (loop) expect(loop[1].y - width / 2).toBeGreaterThan(lowest);
    }
  });

  it("of two, of one, and with no beginning stays in the box", () => {
    lay(flow("a>b 5, b>a 3"));
    lay(flow("a>a 5"));
    lay(flow("a>b 5, b>c 5, c>a 5"));
    lay(flow("a>b 5, b>c 5, c>a 5"), { ...box, orientation: "vertical" });
  });

  it("keeps ways back apart from each other", () => {
    const { layout } = lay(flow("a>b 9, b>c 9, c>d 9, d>a 3, c>a 2, d>b 2, b>b 1"));
    const lanes = layout.ribbons
      .flatMap(({ loop, width }) => (loop ? [[loop[1].y - width / 2, loop[1].y + width / 2]] : []))
      .sort((a, b) => (a[0] as number) - (b[0] as number));
    expect(lanes).toHaveLength(4);
    lanes.slice(1).forEach(([top], i) => {
      expect(top).toBeGreaterThan(lanes[i]?.[1] as number);
    });
  });

  it("keeps the ways back beside two neighbouring columns apart, however thick the bars", () => {
    for (const nodeWidth of [0, 12, 40, 1000]) {
      const { layout } = lay(flow("a>a 90, a>b 1, b>b 90, b>c 1, c>c 90"), {
        width: 240,
        height: 600,
        nodeWidth,
      });
      const ways = layout.ribbons.flatMap(({ loop, width }) => (loop ? [{ loop, width }] : []));
      expect(ways).toHaveLength(3);
      ways.slice(1).forEach(({ loop, width }, i) => {
        const before = ways[i] as (typeof ways)[number];
        expect(before.loop[0].x + before.width / 2).toBeLessThan(loop[3].x - width / 2);
      });
    }
  });

  it("follows a chain of 20,000 steps without overflowing the stack", () => {
    const chain = Array.from({ length: 20_000 }, (_, i) => ({
      source: `${i}`,
      target: `${(i + 1) % 20_000}`,
      value: 1,
    }));
    const layout = sankeyLayout(graph(null, chain), { ...box, passes: 1 });
    expect(layout.columns).toHaveLength(20_000);
    expect(layout.ribbons.filter((ribbon) => ribbon.loop)).toHaveLength(1);
  });
});

describe("the order", () => {
  /** How many pairs of ribbons between the same two columns cross. */
  const crossings = ({ data, layout }: ReturnType<typeof lay>) => {
    let count = 0;
    data.links.forEach((a, i) => {
      data.links.slice(0, i).forEach((b, j) => {
        const one = layout.ribbons[i] as SankeyRibbon;
        const two = layout.ribbons[j] as SankeyRibbon;
        const together =
          layout.nodes[a.source]?.column === layout.nodes[b.source]?.column &&
          layout.nodes[a.target]?.column === layout.nodes[b.target]?.column;
        if (together && (one.from.y - two.from.y) * (one.to.y - two.to.y) < 0) count++;
      });
    });
    return count;
  };

  it("untangles what need not cross", () => {
    const links = flow("a>z 5, b>y 5, c>x 5, z>p 5, y>q 5, x>r 5");
    const nodes = [..."abcxyzpqr"].map((id) => ({ id }));
    expect(crossings(lay(links, { ...box, order: "data" }, nodes))).toBeGreaterThan(0);
    expect(crossings(lay(links, box, nodes))).toBe(0);
  });

  it("has far fewer crossings than the data's own in a large flow", () => {
    const links = stages(5, 12, 2);
    const own = crossings(lay(links, { ...box, order: "data" }));
    expect(crossings(lay(links))).toBeLessThan(own * 0.6);
  });

  it("lets a node with two targets pass one that is level with it", () => {
    // Free of crossings only with p above q: q goes to both, p to the upper one alone.
    const links = flow("q>x 13, q>y 8, r>y 25, p>x 11, s>y 22, y>n 19, x>m 20");
    expect(crossings(lay(links))).toBe(0);
  });

  it("keeps nodes without links last, also when another is drawn down to its target", () => {
    const nodes = [..."xabcd"].map((id) => ({ id }));
    const { at } = lay(flow("a>c 11, c>d 19, b>d 2"), box, nodes);
    expect(at.x?.column).toBe(at.b?.column);
    expect(at.x?.y).toBeGreaterThan(at.b?.y as number);
  });

  it("is the nodes' own on request", () => {
    const { data, layout } = lay(stages(4, 8, 2), { ...box, order: "data" });
    const tops = new Map<number, number>();
    data.nodes.forEach((_, i) => {
      const { column, y } = layout.nodes[i] as { column: number; y: number };
      expect(y).toBeGreaterThan(tops.get(column) ?? -1);
      tops.set(column, y);
    });
  });

  it("draws a chain as one level band", () => {
    const { layout } = lay(flow("a>b 5, b>c 5, c>d 5"));
    for (const { from, to } of layout.ribbons) expect(to.y).toBeCloseTo(from.y, 9);
  });

  it("puts nodes that want the same place evenly around it", () => {
    const { at } = lay(flow("a>x 5, b>x 5, x>p 3, x>q 3, x>r 2, x>s 2"), { ...box, nodeGap: 20 });
    const middle = (at.x?.y ?? 0) + (at.x?.height ?? 0) / 2;
    expect(at.a?.height).toBeCloseTo(120, 6);
    expect(middle - (at.a?.y ?? 0)).toBeCloseTo(130, 6);
    expect((at.b?.y ?? 0) + 120 - middle).toBeCloseTo(130, 6);
  });
});

describe("downwards", () => {
  it("is the same picture with the sides changed over", () => {
    const { layout: right } = lay(returns, { width: 500, height: 300 });
    const { layout: down } = lay(returns, { width: 300, height: 500, orientation: "vertical" });
    expect(down.columns).toEqual(right.columns);
    expect(down.nodes.map(({ x, y, width, height }) => [y, x, height, width])).toEqual(
      right.nodes.map(({ x, y, width, height }) => [x, y, width, height]),
    );
    const turned = (ribbon: SankeyRibbon) =>
      ribbonPath(ribbon).replace(/A[\d.]+ [\d.]+ 0 0 [01] /g, "L");
    const pairs = (path: string) => path.replace(/([-\d.]+) ([-\d.]+)/g, "$2 $1");
    expect(down.ribbons.map(turned)).toEqual(right.ribbons.map((ribbon) => pairs(turned(ribbon))));
  });
});

describe("ribbonPath", () => {
  const ribbon = {
    from: { x: 10, y: 50 },
    to: { x: 110, y: 20 },
    width: 8,
    loop: null,
    vertical: false,
  };

  it("draws a closed band as thick as the ribbon", () => {
    expect(ribbonPath(ribbon)).toBe("M10 46C60 46 60 16 110 16L110 24C60 24 60 54 10 54Z");
    expect(
      ribbonPath({ ...ribbon, vertical: true, from: { x: 50, y: 10 }, to: { x: 20, y: 110 } }),
    ).toBe("M46 10C46 60 16 60 16 110L24 110C24 60 54 60 54 10Z");
  });

  it("turns a way back round its corners, the way a clock runs", () => {
    const loop = [
      { x: 120, y: 50 },
      { x: 120, y: 90 },
      { x: 0, y: 90 },
      { x: 0, y: 30 },
    ] as const;
    const way = { from: { x: 110, y: 50 }, to: { x: 10, y: 30 }, width: 8, vertical: false, loop };
    expect(ribbonPath(way)).toBe(
      "M110 46L110 46A14 14 0 0 1 124 60L124 80A14 14 0 0 1 110 94L10 94A14 14 0 0 1 -4 80L-4 40A14 14 0 0 1 10 26L10 26" +
        "L10 34L10 34A6 6 0 0 0 4 40L4 80A6 6 0 0 0 10 86L110 86A6 6 0 0 0 116 80L116 60A6 6 0 0 0 110 54L110 54Z",
    );
  });
});

describe("numbers that break other layouts", () => {
  it("nothing", () => {
    expect(sankeyLayout(graph(null, []), box)).toEqual({ nodes: [], ribbons: [], columns: [] });
  });

  it("one node without a link", () => {
    const { layout } = lay([], box, [{ id: "a" }]);
    expect(layout.nodes[0]).toMatchObject({ column: 0, height: 1 });
  });

  it.each([
    ["huge", [Number.MAX_VALUE, Number.MAX_VALUE, 1]],
    ["tiny", [Number.MIN_VALUE, Number.MIN_VALUE, Number.MIN_VALUE]],
    ["huge beside tiny", [Number.MAX_VALUE, Number.MIN_VALUE, 1]],
    ["all equal", [4, 4, 4]],
  ])("%s", (_, values) => {
    lay(values.map((value, i) => ({ source: "a", target: `${i}`, value })));
    lay(values.map((value, i) => ({ source: `${i}`, target: `${(i + 1) % 3}`, value })));
  });

  it.each([
    { width: 0, height: 0 },
    { width: 300, height: 0 },
    { width: 0, height: 300 },
    { width: 3, height: 3 },
    { width: 300, height: 200, nodeWidth: 1e6, nodeGap: 1e6, passes: 1e12 },
    { width: 300, height: 200, nodeWidth: 0, nodeGap: 0, passes: 0 },
    {
      width: 300,
      height: 200,
      nodeWidth: Number.NaN,
      nodeGap: -5,
      passes: Number.POSITIVE_INFINITY,
    },
  ])("a box or a bar of any size: %j", (options) => {
    lay(budget, options);
    lay(returns, options);
    lay(returns, { ...options, orientation: "vertical" });
  });

  it("a box that isn't measured yet", () => {
    const layout = sankeyLayout(graph(null, returns), { width: Number.NaN, height: -1 });
    for (const { x, y, height } of layout.nodes) expect([x, y, height]).toEqual([0, 0, 0]);
  });
});

it("is sound for 200 made-up graphs, most of them with cycles", () => {
  for (let seed = 1; seed <= 200; seed++) {
    const random = seeded(seed);
    const count = 1 + random(14);
    const links = Array.from({ length: random(40) }, () => ({
      source: `${random(count)}`,
      target: `${random(count)}`,
      value: 10 ** (random(9) - 4),
    }));
    lay(links, {
      width: 40 + random(900),
      height: 20 + random(600),
      nodeGap: random(30),
      orientation: random(2) ? "vertical" : "horizontal",
      align: (["start", "spread", "end"] as const)[random(3)],
      order: random(2) ? "auto" : "data",
    });
  }
});

it("gives the same picture twice, and leaves the graph as it was", () => {
  const data = graph(null, stages(5, 10, 3));
  const before = JSON.stringify(data);
  const first = JSON.stringify(sankeyLayout(data, box));
  expect(JSON.stringify(sankeyLayout(data, box))).toBe(first);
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

it("lays out 2,000 links between 500 nodes in a few milliseconds", () => {
  const data = graph(null, stages(6, 80, 5));
  expect(data.links).toHaveLength(2000);
  // About 14 ms on a quiet machine. The limit only catches work that grows with the square.
  expect(quickest(() => sankeyLayout(data, box))).toBeLessThan(300);
});
