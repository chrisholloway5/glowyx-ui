import { describe, expect, expectTypeOf, it } from "vitest";
import { buildTrace, type TraceNode, type TraceSpan, type TraceTree } from "./trace-tree.js";

const span = (
  id: string,
  parentId: string | null,
  start: number,
  end?: number | null,
  more?: Partial<TraceSpan>,
): TraceSpan => ({ id, parentId, name: id, start, end, ...more });

const at = <T extends TraceSpan>(tree: TraceTree<T>, id: string) =>
  tree.byId.get(id) as TraceNode<T>;
const ids = (nodes: readonly TraceNode[]) => nodes.map(({ id }) => id);

/** Whether a run takes less than `limit` ms. Others use the machine too, so it may try again. */
function under(limit: number, run: () => unknown): boolean {
  for (let i = 0; i < 40; i++) {
    const start = performance.now();
    run();
    if (performance.now() - start < limit) return true;
  }
  return false;
}

describe("buildTrace: the tree", () => {
  it("nests spans that come in any order, and sorts them by their start", () => {
    const tree = buildTrace([
      span("late", "root", 60, 90),
      span("deep", "early", 15, 20),
      span("root", null, 10, 100),
      span("early", "root", 12, 50),
    ]);
    expect(ids(tree.roots)).toEqual(["root"]);
    expect(ids(at(tree, "root").children)).toEqual(["early", "late"]);
    expect(at(tree, "deep")).toMatchObject({ depth: 2, offset: 5, length: 5, flags: [] });
    expect(at(tree, "deep").parent).toBe(at(tree, "early"));
    expect(at(tree, "root")).toMatchObject({ depth: 0, offset: 0, length: 90, parent: null });
    expect([tree.start, tree.end]).toEqual([10, 100]);
  });

  it("keeps spans that start together in the order they came in", () => {
    const tree = buildTrace([span("r", null, 0, 9), span("b", "r", 1, 2), span("a", "r", 1, 2)]);
    expect(ids(at(tree, "r").children)).toEqual(["b", "a"]);
  });

  it("shows a child whose parent isn't there yet as a root, and nests it once it is", () => {
    const child = span("child", "parent", 5, 8);
    const before = buildTrace([child]);
    expect(ids(before.roots)).toEqual(["child"]);
    expect(at(before, "child").flags).toEqual(["orphan"]);

    const after = buildTrace([child, span("parent", null, 0, 10)]);
    expect(ids(after.roots)).toEqual(["parent"]);
    expect(at(after, "child")).toMatchObject({ depth: 1, flags: [] });
  });

  it("takes null, undefined and an empty text for no parent", () => {
    const tree = buildTrace([
      span("a", null, 0, 1),
      span("b", "", 1, 2),
      { id: "c", name: "c", start: 2, end: 3 },
    ]);
    expect(tree.roots.map(({ flags }) => flags)).toEqual([[], [], []]);
  });

  it("cuts a loop of parents at its earliest span", () => {
    const tree = buildTrace([
      span("tail", "b", 9, 10),
      span("a", "c", 5, 9),
      span("b", "a", 2, 9),
      span("c", "b", 7, 9),
    ]);
    expect(ids(tree.roots)).toEqual(["b"]);
    expect(at(tree, "b").flags).toEqual(["cycle"]);
    expect(ids(at(tree, "b").children)).toEqual(["c", "tail"]);
    expect(ids(at(tree, "c").children)).toEqual(["a"]);
    expect(at(tree, "a").flags).not.toContain("cycle");
  });

  it("doesn't cut a loop at a span whose start can't be read", () => {
    const tree = buildTrace([span("a", "b", Number.NaN, 9), span("b", "a", 2, 9)]);
    expect(ids(tree.roots)).toEqual(["b"]);
  });

  it("makes a root of a span that names itself as its parent", () => {
    const tree = buildTrace([span("a", "a", 0, 1)]);
    expect(ids(tree.roots)).toEqual(["a"]);
    expect(at(tree, "a").flags).toEqual(["cycle"]);
  });

  it("lets a later span replace the earlier one with its id", () => {
    const tree = buildTrace([
      span("a", null, 0, undefined, { status: "running" }),
      span("b", "a", 1, 2),
      span("a", null, 0, 7, { status: "done" }),
    ]);
    expect(tree.byId.size).toBe(2);
    expect(at(tree, "a")).toMatchObject({ length: 7, span: { status: "done" } });
    expect(ids(at(tree, "a").children)).toEqual(["b"]);
  });

  it("counts the errors below a span, without its own", () => {
    const tree = buildTrace([
      span("root", null, 0, 9, { status: "error" }),
      span("a", "root", 1, 5, { status: "error" }),
      span("b", "a", 2, 4, { status: "error" }),
      span("c", "root", 6, 7, { status: "done" }),
    ]);
    expect(["root", "a", "b", "c"].map((id) => at(tree, id).errors)).toEqual([2, 1, 0, 0]);
  });

  it("gives an empty tree without spans", () => {
    expect(buildTrace([])).toEqual({
      roots: [],
      byId: new Map(),
      start: 0,
      end: 0,
      gaps: [],
      path: [],
    });
  });

  it("changes neither the list nor its spans, and keeps their type", () => {
    const spans = [
      { ...span("b", "a", 1, 2), host: "eu-1" },
      { ...span("a", null, 3, 4), host: "x" },
    ];
    const copy = structuredClone(spans);
    const tree = buildTrace(Object.freeze(spans));
    expect(spans).toEqual(copy);
    expect(at(tree, "b").span).toBe(spans[0]);
    expectTypeOf(at(tree, "b").span.host).toEqualTypeOf<string>();
  });
});

describe("buildTrace: times", () => {
  it("takes the time of children off once where they overlap", () => {
    const tree = buildTrace([
      span("root", null, 0, 100),
      span("a", "root", 10, 50),
      span("b", "root", 30, 60),
      span("inside", "root", 35, 40),
      span("c", "root", 70, 80),
    ]);
    expect(at(tree, "root").ownTime).toBe(40);
    expect(at(tree, "a").ownTime).toBe(40);
  });

  it("takes only the part of a child off that lies within its parent", () => {
    const tree = buildTrace([
      span("root", null, 0, 10),
      span("a", "root", 8, 30),
      span("b", "root", 20, 25),
    ]);
    expect(at(tree, "root").ownTime).toBe(8);
    expect(tree.end).toBe(30);
  });

  it("takes nothing off for a child that starts after its parent has ended, and adds nothing", () => {
    const tree = buildTrace([
      span("root", null, 0, 10),
      span("a", "root", 2, 5),
      span("later", "root", 40, 50),
    ]);
    expect(at(tree, "root")).toMatchObject({ length: 10, ownTime: 7 });
  });

  it("lets an open span run until now", () => {
    const spans = [span("root", null, 100), span("step", "root", 110, null)];
    const tree = buildTrace(spans, { now: 150 });
    expect(at(tree, "root")).toMatchObject({ length: 50, ownTime: 10, flags: [] });
    expect(at(tree, "step")).toMatchObject({ offset: 10, length: 40, flags: [] });
    expect(tree.end).toBe(150);
  });

  it("ends open spans at the last time it knows when it isn't told what time it is", () => {
    const tree = buildTrace([
      span("root", null, 0),
      span("a", "root", 5, 30),
      span("b", "root", 40),
    ]);
    expect(at(tree, "root").length).toBe(40);
    expect(at(tree, "b").length).toBe(0);
  });

  it("ends an open span with its parent, however deep it is", () => {
    const tree = buildTrace(
      [
        span("root", null, 0, 20),
        span("a", "root", 5),
        span("b", "a", 8),
        span("late", "root", 25),
      ],
      { now: 1000 },
    );
    expect(at(tree, "a")).toMatchObject({ length: 15, flags: ["unfinished"] });
    expect(at(tree, "b")).toMatchObject({ length: 12, flags: ["unfinished"] });
    expect(at(tree, "late")).toMatchObject({ length: 0, flags: ["unfinished"] });
  });

  it("gives a span that ends before it starts, or starts after now, no length", () => {
    const tree = buildTrace([span("a", null, 10, 4), span("b", null, 60)], { now: 50 });
    expect(at(tree, "a").length).toBe(0);
    expect(at(tree, "b").length).toBe(0);
  });

  it("moves a child that starts before its parent, with all below it", () => {
    const tree = buildTrace([
      span("root", null, 100, 200),
      span("other-clock", "root", 40, 90),
      span("below", "other-clock", 50, 60),
      span("fine", "root", 120, 130),
    ]);
    expect(at(tree, "other-clock")).toMatchObject({ offset: 0, length: 50, flags: ["shifted"] });
    expect(at(tree, "below")).toMatchObject({ offset: 10, length: 10, flags: ["shifted"] });
    expect(at(tree, "other-clock").span.start).toBe(40);
    expect(at(tree, "fine").flags).toEqual([]);
    expect(tree.start).toBe(100);
  });

  it("keeps the order of children that were all moved to their parent's start", () => {
    const tree = buildTrace([
      span("root", null, 100, 200),
      span("second", "root", 60, 90),
      span("first", "root", 40, 50),
    ]);
    expect(ids(at(tree, "root").children)).toEqual(["first", "second"]);
  });

  it("puts a span whose start can't be read at its parent's start", () => {
    const tree = buildTrace([span("root", null, 5, 9), span("a", "root", Number.NaN, 7)]);
    expect(at(tree, "a")).toMatchObject({ offset: 0, length: 2 });
    expect(at(buildTrace([span("alone", null, Number.NaN, 7)]), "alone").length).toBe(0);
  });
});

describe("buildTrace: gaps", () => {
  it("lists the stretches in which only spans with children were open", () => {
    const tree = buildTrace([
      span("root", null, 1000, 2000),
      span("a", "root", 1000, 1100),
      span("b", "root", 1050, 1200),
      span("c", "root", 1900, 1950),
    ]);
    expect(tree.gaps).toEqual([
      { offset: 200, length: 700 },
      { offset: 950, length: 50 },
    ]);
  });

  it("finds them between roots, and none where a span without children runs", () => {
    expect(buildTrace([span("a", null, 0, 5), span("b", null, 8, 9)]).gaps).toEqual([
      { offset: 5, length: 3 },
    ]);
    expect(buildTrace([span("a", null, 0, 5)]).gaps).toEqual([]);
  });

  it("finds none between steps that follow each other in fractions", () => {
    const steps = Array.from({ length: 50 }, (_, i) => span(`s${i}`, "run", i / 7, (i + 1) / 7));
    expect(buildTrace([span("run", null, 0, 50 / 7), ...steps]).gaps).toEqual([]);
    const later = steps.slice(1);
    expect(buildTrace([span("run", null, 1 / 7, 50 / 7), ...later]).gaps).toEqual([]);
  });

  it("counts the time a step waits for a person as a gap", () => {
    const tree = buildTrace(
      [
        span("run", null, 0),
        span("search", "run", 0, 10),
        span("approval", "run", 10, null, { status: "waiting" }),
      ],
      { now: 500 },
    );
    expect(tree.gaps).toEqual([{ offset: 10, length: 490 }]);
  });
});

describe("buildTrace: the path", () => {
  it("goes back from the end, from each span to the one it waited for", () => {
    // Worked by hand: "render" ended last and waited for "slow"; "fast" was done long before that,
    // and within "slow" only "query" ran until its end.
    const tree = buildTrace([
      span("request", null, 0, 100),
      span("auth", "request", 0, 10),
      span("fast", "request", 10, 30),
      span("slow", "request", 10, 70),
      span("connect", "slow", 12, 20),
      span("query", "slow", 15, 70),
      span("render", "request", 70, 98),
    ]);
    expect(tree.path).toEqual(["request", "auth", "slow", "query", "render"]);
  });

  it("follows a child that goes on after its parent has ended", () => {
    const tree = buildTrace([
      span("request", null, 0, 20),
      span("read", "request", 0, 5),
      span("send", "request", 5, 15),
      span("mail", "send", 10, 90),
    ]);
    expect(tree.path).toEqual(["request", "read", "send", "mail"]);
  });

  it("isn't led astray by fractions", () => {
    // start + (end - start) isn't always end.
    for (let i = 1; i < 50; i++) {
      const start = i / 7;
      const tree = buildTrace([span("run", null, 0.1, 100.3), span("step", "run", start, 100.3)]);
      expect(tree.path).toEqual(["run", "step"]);
    }
  });

  it("isn't led astray by fractions below a span that was moved", () => {
    const steps = Array.from({ length: 50 }, (_, i) => span(`s${i}`, "agent", i / 7, (i + 1) / 7));
    const tree = buildTrace([
      span("run", null, 1.1, 20),
      span("agent", "run", 0, 50 / 7),
      ...steps,
    ]);
    expect(tree.path).toEqual(["run", "agent", ...steps.map(({ id }) => id)]);
    expect(tree.gaps).toHaveLength(1);
  });

  it("goes from root to root", () => {
    const tree = buildTrace([
      span("build", null, 0, 50),
      span("lint", null, 0, 20),
      span("deploy", null, 50, 60),
    ]);
    expect(tree.path).toEqual(["build", "deploy"]);
  });

  it("leaves out what took no time", () => {
    const tree = buildTrace([span("run", null, 0, 9), span("mark", "run", 9, 9)]);
    expect(tree.path).toEqual(["run"]);
  });
});

describe("buildTrace: many spans", () => {
  it("takes 10,000 spans in under 50 ms", () => {
    const spans = Array.from({ length: 10_000 }, (_, i) => {
      // Goes through every number once, far from their order.
      const n = (i * 7919) % 10_000;
      return span(`s${n}`, n === 0 ? null : `s${Math.floor((n - 1) / 4)}`, n, 20_000 - n);
    });
    expect(buildTrace(spans).byId.size).toBe(10_000);
    expect(under(50, () => buildTrace(spans))).toBe(true);
  }, 30_000);

  it("goes 10,000 levels deep, and round a loop of as many", () => {
    const chain = Array.from({ length: 10_000 }, (_, i) =>
      span(`s${i}`, i === 0 ? null : `s${i - 1}`, i, 20_000 - i),
    );
    const tree = buildTrace(chain);
    expect(at(tree, "s9999").depth).toBe(9999);
    expect(tree.path).toHaveLength(10_000);
    const loop = [span("s0", "s9999", 0, 20_000), ...chain.slice(1)];
    expect(ids(buildTrace(loop).roots)).toEqual(["s0"]);
  }, 30_000);
});
