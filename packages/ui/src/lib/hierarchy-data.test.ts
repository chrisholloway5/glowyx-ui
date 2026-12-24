import { describe, expect, expectTypeOf, it } from "vitest";
import {
  fromRows,
  type HierarchyNode,
  type HierarchyRecord,
  hierarchy,
  pathOf,
} from "./hierarchy-data.js";

const leaf = (name: string, value?: number | null): HierarchyNode => ({ name, value });
const branch = (name: string, ...children: HierarchyNode[]): HierarchyNode => ({ name, children });

const world = branch(
  "World",
  branch("Asia", leaf("Japan", 30), leaf("India", 50)),
  branch("Europe", leaf("France", 70), leaf("Spain", 20), leaf("Other", 5)),
  branch("Africa", leaf("Kenya", 10), leaf("Other", 5)),
);

const ids = (records: readonly HierarchyRecord<unknown>[]) => records.map(({ id }) => id);
const byName = <T>(records: readonly HierarchyRecord<T>[], name: string) =>
  records.find((record) => record.name === name) as HierarchyRecord<T>;

/** A chain of `levels` nodes below the root, the last with a value. */
function chain(levels: number): HierarchyNode {
  let node = leaf("n", 7);
  for (let i = 0; i < levels; i++) node = branch("n", node);
  return node;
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

describe("hierarchy", () => {
  it("sums branches and puts the largest first", () => {
    const records = hierarchy(world);
    expect(records.map(({ name, value }) => [name, value])).toEqual([
      ["World", 190],
      ["Europe", 95],
      ["France", 70],
      ["Spain", 20],
      ["Other", 5],
      ["Asia", 80],
      ["India", 50],
      ["Japan", 30],
      ["Africa", 15],
      ["Kenya", 10],
      ["Other", 5],
    ]);
  });

  it("keeps the order of the data when asked to, and of equal values always", () => {
    expect(hierarchy(world, { sort: "none" }).map(({ name }) => name)).toEqual(
      "World Asia Japan India Europe France Spain Other Africa Kenya Other".split(" "),
    );
    const equal = branch("All", leaf("b", 1), leaf("a", 1), leaf("c", 1));
    expect(ids(hierarchy(equal))).toEqual(["/", "/b", "/a", "/c"]);
  });

  it("links the records and says where each stands", () => {
    const records = hierarchy(world);
    const [root, europe, france] = records as [HierarchyRecord, HierarchyRecord, HierarchyRecord];
    expect(records.map(({ index }) => index)).toEqual(records.map((_, i) => i));
    expect(root).toMatchObject({ parent: null, depth: 0, height: 2, size: 11 });
    expect(europe).toMatchObject({ depth: 1, height: 1, size: 4 });
    expect(europe.parent).toBe(root);
    expect(europe.children[0]).toBe(france);
    expect(france.node).toBe(world.children?.[1]?.children?.[0]);
    expect(records.slice(europe.index, europe.index + europe.size)).toEqual([
      europe,
      ...europe.children,
    ]);
    expect(pathOf(france)).toEqual([root, europe, france]);
    expect(pathOf(root)).toEqual([root]);
  });

  it("doesn't change the data", () => {
    const freeze = (node: HierarchyNode): HierarchyNode =>
      Object.freeze({
        ...node,
        ...(node.children && { children: Object.freeze(node.children.map(freeze)) }),
      });
    expect(() => hierarchy(freeze(world))).not.toThrow();
  });

  it("takes a root without children, and children that are empty or null", () => {
    expect(hierarchy(leaf("Alone", 4))).toMatchObject([{ id: "/", value: 4, size: 1, height: 0 }]);
    expect(hierarchy(branch("Empty"))).toMatchObject([{ value: 0, children: [] }]);
    const holes = { name: "Holes", children: [null, leaf("a", 1), undefined] };
    expect(hierarchy(holes as unknown as HierarchyNode).map(({ name }) => name)).toEqual([
      "Holes",
      "a",
    ]);
  });

  it("counts negative and missing values as 0, and keeps what was given for the table", () => {
    const records = hierarchy(
      branch(
        "All",
        leaf("down", -5),
        leaf("none", null),
        leaf("nan", Number.NaN),
        leaf("endless", Number.POSITIVE_INFINITY),
        leaf("text", "12" as unknown as number),
        leaf("missing"),
        leaf("up", 5),
      ),
      { sort: "none" },
    );
    expect(records.map(({ value }) => value)).toEqual([5, 0, 0, 0, 0, 0, 0, 5]);
    expect(records.map(({ own }) => own)).toEqual([null, -5, null, null, null, null, null, 5]);
  });

  it("keeps what a branch has beyond its children as a rest", () => {
    const more = { ...branch("a", leaf("b", 3), leaf("c", 4)), value: 10 };
    expect(hierarchy(more)[0]).toMatchObject({ value: 10, own: 10, rest: 3 });
    const less = { ...branch("a", leaf("b", 3), leaf("c", 4)), value: 5 };
    expect(hierarchy(less)[0]).toMatchObject({ value: 7, own: 5, rest: 0 });
  });

  it("takes the noise of adding fractions for no rest", () => {
    const tenths = {
      ...branch("a", ...Array.from({ length: 10 }, () => leaf("b", 0.1))),
      value: 1,
    };
    // Ten tenths add up to 0.9999999999999999.
    expect(hierarchy(tenths)[0]).toMatchObject({ rest: 0 });
  });

  it("stays finite with huge numbers and exact with tiny ones", () => {
    const huge = Number.MAX_VALUE;
    expect(hierarchy(branch("a", leaf("b", huge), leaf("c", huge)))[0]?.value).toBe(huge);
    expect(hierarchy(branch("a", leaf("b", 5e-324), leaf("c", 5e-324)))[0]?.value).toBe(1e-323);
  });

  it("makes unique ids for equal names", () => {
    expect(ids(hierarchy(world))).toEqual([
      "/",
      "/Europe",
      "/Europe/France",
      "/Europe/Spain",
      "/Europe/Other",
      "/Asia",
      "/Asia/India",
      "/Asia/Japan",
      "/Africa",
      "/Africa/Kenya",
      "/Africa/Other",
    ]);
    const twins = branch("All", leaf("Other", 1), leaf("Other", 2), leaf("Other~2", 3));
    const twinIds = ids(hierarchy(twins, { sort: "none" }));
    expect(new Set(twinIds).size).toBe(4);
    expect(twinIds.slice(0, 3)).toEqual(["/", "/Other", "/Other~2"]);
  });

  it("gives equal names the same ids however their values change", () => {
    const of = (first: number, second: number) =>
      hierarchy(branch("All", leaf("Other", first), leaf("Other", second)));
    const idOf = (records: HierarchyRecord[], value: number) =>
      records.find((record) => record.value === value)?.id;
    expect(idOf(of(1, 2), 1)).toBe(idOf(of(1, 0.5), 1));
  });

  it("keeps given ids, builds on them, and never takes one for another node", () => {
    const records = hierarchy(
      branch(
        "All",
        leaf("eu", 9),
        { id: "eu", name: "Europe", children: [leaf("France", 5)] },
        { id: "/eu", name: "Else", value: 1 },
        { id: "eu", name: "Again", value: 1 },
      ),
      { sort: "none" },
    );
    expect(ids(records)).toEqual(["/", "/eu~2", "eu", "eu/France", "/eu", "eu~2"]);
  });

  it("keeps an id that only one node has, whatever a doubled one becomes", () => {
    const records = hierarchy(
      branch(
        "All",
        { id: "x", name: "a" },
        { id: "x", name: "b" },
        { id: "x~2", name: "c" },
        { id: "x~3", name: "d" },
      ),
      { sort: "none" },
    );
    expect(ids(records)).toEqual(["/", "x", "x~4", "x~2", "x~3"]);
  });

  it("makes no id that a layout gives to merged marks", () => {
    const paths = branch("Site", branch("/api", leaf("/rest", 1), leaf("", 1), leaf("/rest2", 1)));
    expect(ids(hierarchy(paths, { sort: "none" }))).toEqual([
      "/",
      "//api",
      "//api//rest~2",
      "//api/",
      "//api//rest2~2",
    ]);
  });

  it("cuts a circle where it closes, and draws a shared branch twice", () => {
    const a: HierarchyNode & { children: HierarchyNode[] } = { name: "a", children: [] };
    const b = branch("b", a, leaf("c", 2));
    a.children.push(b, a);
    const records = hierarchy(a);
    expect(records.map(({ name, cut }) => [name, cut])).toEqual([
      ["a", true],
      ["b", true],
      ["c", false],
    ]);
    const shared = branch("shared", leaf("x", 1));
    expect(
      ids(hierarchy(branch("All", branch("one", shared), branch("two", shared)))),
    ).toHaveLength(7);
  });

  it("goes down 10,000 levels without overflowing the stack", () => {
    const records = hierarchy(chain(10_000));
    expect(records).toHaveLength(10_001);
    expect(records[0]).toMatchObject({ value: 7, height: 10_000 });
    expect(new Set(ids(records)).size).toBe(10_001);
    // Ids stay short however deep they are.
    expect(Math.max(...records.map(({ id }) => id.length))).toBeLessThan(250);
    expect(pathOf(records[10_000] as HierarchyRecord)).toHaveLength(10_001);
  });

  it(
    "handles 10,000 nodes under 50 ms, all of one name too",
    () => {
      const wide = branch(
        "All",
        ...Array.from({ length: 100 }, (_, i) =>
          branch(`b${i}`, ...Array.from({ length: 100 }, (_, k) => leaf(`l${k}`, (i * k) % 97))),
        ),
      );
      const same = branch("All", ...Array.from({ length: 10_000 }, () => leaf("Other", 1)));
      expect(under(50, () => hierarchy(wide))).toBe(true);
      expect(under(50, () => hierarchy(same))).toBe(true);
      expect(under(50, () => hierarchy(chain(10_000)))).toBe(true);
    },
    SLOW,
  );

  it("knows the caller's own kind of node, and refuses a wrong one", () => {
    interface Step extends HierarchyNode {
      detail: string;
      children?: readonly Step[] | undefined;
    }
    const step: Step = { name: "a", detail: "first" };
    expectTypeOf(hierarchy(step)).toEqualTypeOf<HierarchyRecord<Step>[]>();
    expectTypeOf(hierarchy(world)).toEqualTypeOf<HierarchyRecord[]>();
    // A node written in place is a node like any other, not one with exactly these fields.
    const written = hierarchy({ name: "a", children: [{ name: "b", value: 1 }] });
    expectTypeOf(written[0]?.node.children).toExtend<readonly HierarchyNode[] | undefined>();
    // @ts-expect-error A name is needed.
    hierarchy({ value: 1 });
    // @ts-expect-error A value is a number.
    hierarchy({ name: "a", value: "1" });
    // @ts-expect-error There is no such order.
    hierarchy(world, { sort: "name" });
  });
});

describe("fromRows", () => {
  interface Row {
    key: number;
    above: number | null;
    title: string;
    amount: number | null;
    tint?: string;
    since: Date;
  }
  const since = new Date(0);
  const row = (key: number, above: number | null, title: string, amount: number | null = null) => ({
    key,
    above,
    title,
    amount,
    since,
  });
  const keys = { id: "key", parent: "above", name: "title", value: "amount" } as const;

  it("nests rows in any order, with numbers for ids", () => {
    const rows: Row[] = [
      row(3, 2, "France", 70),
      row(1, null, "World"),
      row(2, 1, "Europe"),
      { ...row(4, 2, "Spain", 0), tint: "teal" },
    ];
    expect(fromRows(rows, { ...keys, color: "tint" })).toEqual({
      id: "1",
      name: "World",
      children: [
        {
          id: "2",
          name: "Europe",
          children: [
            { id: "3", name: "France", value: 70 },
            { id: "4", name: "Spain", value: 0, color: "teal" },
          ],
        },
      ],
    });
  });

  it("puts a root around several rows at the top, or around one when it is named", () => {
    const two: Row[] = [row(1, null, "a", 1), row(2, null, "b", 2)];
    expect(fromRows(two, keys)).toEqual({
      name: "",
      children: [
        { id: "1", name: "a", value: 1 },
        { id: "2", name: "b", value: 2 },
      ],
    });
    expect(fromRows(two.slice(0, 1), { ...keys, root: "All" })).toEqual({
      name: "All",
      children: [{ id: "1", name: "a", value: 1 }],
    });
    expect(fromRows(two.slice(0, 1), keys)).toEqual({ id: "1", name: "a", value: 1 });
  });

  it("keeps more fields of the rows, for the charts that show them", () => {
    const rows = [
      { id: "a", up: null, name: "Start", link: null, hours: 2 },
      { id: "b", up: "a", name: "Paid", link: "yes", hours: 3 },
    ];
    const root = fromRows(rows, {
      id: "id",
      parent: "up",
      name: "name",
      fields: ["link", "hours"],
    });
    expect(root).toEqual({
      id: "a",
      name: "Start",
      link: null,
      hours: 2,
      children: [{ id: "b", name: "Paid", link: "yes", hours: 3 }],
    });
    const [, paid] = hierarchy(root);
    expect(paid?.node.link).toBe("yes");
    expectTypeOf(root.children?.[0]?.hours).toEqualTypeOf<number | undefined>();
    // Without them, the nodes are what every tree chart takes, and nothing more.
    const plain = fromRows(rows, { id: "id", parent: "up", name: "name" });
    expectTypeOf(plain).toExtend<HierarchyNode>();
    // @ts-expect-error The hours weren't asked for.
    expect(plain.hours).toBeUndefined();
  });

  it("is a root alone when there are no rows", () => {
    expect(fromRows([] as Row[], keys)).toEqual({ name: "", children: [] });
    expect(hierarchy(fromRows([] as Row[], keys))).toMatchObject([{ value: 0 }]);
  });

  it("puts an orphan under the root", () => {
    const rows: Row[] = [row(5, 99, "lost", 4), row(1, null, "All"), row(2, 1, "a", 1)];
    expect(fromRows(rows, keys).children?.map(({ name }) => name)).toEqual(["a", "lost"]);
    // The top of a part of a larger table has a parent that isn't there, and is the root all the same.
    expect(fromRows([row(2, 1, "part"), row(3, 2, "a", 1)], keys)).toMatchObject({ name: "part" });
  });

  it("survives a circle, one row that is its own parent and one after it", () => {
    const rows: Row[] = [
      row(1, null, "All"),
      row(2, 4, "a"),
      row(3, 2, "b"),
      row(4, 3, "c"),
      row(5, 5, "self", 1),
      row(6, 4, "below", 2),
    ];
    const records = hierarchy(fromRows(rows, keys));
    expect(ids(records).sort()).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(records[0]).toMatchObject({ name: "All", value: 3 });
    expect(byName(records, "self").parent?.name).toBe("All");
    expect(pathOf(byName(records, "below")).map(({ name }) => name)).toContain("c");
  });

  it("loses no row to a doubled or a missing id", () => {
    const rows = [
      { id: "a", up: "", name: "first" },
      { id: "a", up: "", name: "second" },
      { id: null, up: "a", name: "nameless" },
      { id: "b", up: "a", name: null },
      { id: "__proto__", up: "constructor", name: "odd" },
    ];
    const records = hierarchy(fromRows(rows, { id: "id", parent: "up", name: "name" }));
    expect(records).toHaveLength(6);
    expect(new Set(ids(records)).size).toBe(6);
    expect(byName(records, "nameless").parent?.name).toBe("first");
  });

  it(
    "nests 10,000 rows, and a chain of as many, under 50 ms",
    () => {
      const wide = Array.from({ length: 10_000 }, (_, i) =>
        row(i, i === 0 ? null : (i - 1) >> 3, `n${i}`, i),
      );
      const deep = Array.from({ length: 10_000 }, (_, i) => row(i, i + 1, `n${i}`, 1));
      expect(under(50, () => fromRows(wide, keys))).toBe(true);
      expect(under(50, () => fromRows(deep, keys))).toBe(true);
      expect(hierarchy(fromRows(deep, keys))[0]).toMatchObject({ name: "n9999", height: 9_999 });
    },
    SLOW,
  );

  it("refuses fields that can't be what they are named for", () => {
    const rows: Row[] = [];
    // @ts-expect-error There is no such field.
    fromRows(rows, { ...keys, id: "keys" });
    // @ts-expect-error A date can't be a name.
    fromRows(rows, { ...keys, name: "since" });
    // @ts-expect-error A text can't be a value.
    fromRows(rows, { ...keys, value: "title" });
    // @ts-expect-error A number can't be a colour.
    fromRows(rows, { ...keys, color: "amount" });
    // @ts-expect-error There is no such field to keep.
    fromRows(rows, { ...keys, fields: ["amounts"] });
    const own = [{ id: "a", up: null, name: "a", value: 1, link: "" }];
    fromRows(own, { id: "id", parent: "up", name: "name", fields: ["link"] });
    // @ts-expect-error A node has a value of its own, whose place this would take.
    fromRows(own, { id: "id", parent: "up", name: "name", fields: ["value"] });
  });
});
