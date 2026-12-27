import { describe, expect, it, vi } from "vitest";
import { diffObjects, type ObjectDiffOptions, plainValue, writeEntry } from "./object-diff-math.js";

const short = (before: unknown, after: unknown, options?: ObjectDiffOptions) =>
  diffObjects(before, after, options).map(({ kind, path }) => `${kind} ${path.join(".")}`);

const day = (text: string) => new Date(text);
const a = { id: "a", n: 1 };
const b = { id: "b", n: 2 };
const c = { id: "c", n: 3 };
const byId = { listKey: "id" };

describe("diffObjects", () => {
  it.each<[string, unknown, unknown, string[], ObjectDiffOptions?]>([
    ["equal numbers", 1, 1, []],
    ["other numbers", 1, 2, ["changed "]],
    ["a number and its text", { x: 1 }, { x: "1" }, ["changed x"]],
    ["NaN twice", { x: Number.NaN }, { x: Number.NaN }, []],
    ["NaN and a number", { x: Number.NaN }, { x: 0 }, ["changed x"]],
    ["null and undefined", { x: null }, { x: undefined }, ["changed x"]],
    ["undefined and missing", { x: undefined }, {}, ["removed x"]],
    ["missing and null", {}, { x: null }, ["added x"]],
    ["the order of keys", { x: 1, y: 2 }, { y: 2, x: 1 }, []],
    ["the same moment", { at: day("2027-01-01") }, { at: day("2027-01-01") }, []],
    ["another moment", { at: day("2027-01-01") }, { at: day("2027-01-02") }, ["changed at"]],
    ["two dates that are none", day("no"), day("never"), []],
    ["a date and its text", day("2027-01-01"), "2027-01-01", ["changed "]],
    ["a text that became a date", "2027-01-01", day("2027-01-01"), ["changed "]],
    ["a nested value", { a: { b: { c: 1 } } }, { a: { b: { c: 2 } } }, ["changed a.b.c"]],
    ["a record that became a list", { x: {} }, { x: [] }, ["changed x"]],
    ["a record that became nothing", { x: {} }, { x: null }, ["changed x"]],
    ["a longer list", [1], [1, 2], ["added 1"]],
    ["a shorter list", [1, 2], [1], ["removed 1"]],
    [
      "a list without a key, by place",
      [a, b],
      [b, a],
      ["changed 0.id", "changed 0.n", "changed 1.id", "changed 1.n"],
    ],
    ["a list by key in another order", [a, b, c], [c, a, b], ["moved c"], byId],
    ["a list by key, an item gone", [a, b, c], [a, c], ["removed b"], byId],
    ["a list by key, an item new", [a, c], [a, b, c], ["added b"], byId],
    [
      "a list by key, a change and a move",
      [a, b],
      [{ ...b, n: 9 }, a],
      ["moved b", "changed b.n"],
      byId,
    ],
    ["a key that is there twice", [a, a], [a, b], ["changed 1.id", "changed 1.n"], byId],
    ["a key that some lack", [a, {}], [a], ["removed 1"], byId],
    ["a key that some new ones lack", [a], [a, {}], ["added 1"], byId],
    ["a key that is a number", [{ id: 1 }, { id: 2 }], [{ id: 2 }, { id: 1 }], ["moved 2"], byId],
    ["the whole, which nobody can ignore", 1, 2, ["changed "], { ignore: () => true }],
    ["the whole, which nobody can hide", { a: 1 }, { a: 2 }, ["changed a"], { hidden: () => true }],
    [
      "a key named for one list",
      { x: [a, b] },
      { x: [b, a] },
      ["moved x.b"],
      { listKey: (path) => (path[0] === "x" ? "id" : null) },
    ],
    [
      "what is ignored",
      { x: 1, at: 1 },
      { x: 1, at: 2, y: 1 },
      ["added y"],
      { ignore: (path) => path[0] === "at" },
    ],
    ["what is ignored and new or gone", { gone: 1 }, { new: 1 }, [], { ignore: () => true }],
    ["maps", new Map([["a", 1]]), new Map([["a", 2]]), ["changed a"]],
    ["sets", new Set([1, 2]), new Set([1]), ["removed 1"]],
    [
      "patterns and addresses",
      { r: /a/g, u: new URL("https://a.example") },
      { r: /b/g, u: new URL("https://a.example") },
      ["changed r"],
    ],
    [
      "what is the same, when asked",
      { x: 1, y: [2] },
      { x: 1, y: [3] },
      ["same x", "changed y.0"],
      { same: true },
    ],
  ])("%s", (_, before, after, expected, options) => {
    expect(short(before, after, options)).toEqual(expected);
  });

  it("stops at a value that holds itself, and says where", () => {
    const one: Record<string, unknown> = { n: 1 };
    one.self = one;
    const two: Record<string, unknown> = { n: 2 };
    two.self = two;
    const onCircle = vi.fn();
    expect(short(one, two, { onCircle })).toEqual(["changed n"]);
    expect(onCircle).toHaveBeenCalledWith(["self"]);
  });

  it("follows a value that stands twice but doesn't hold itself", () => {
    const shared = { n: 1 };
    expect(short({ a: shared, b: shared }, { a: { n: 2 }, b: { n: 3 } })).toEqual([
      "changed a.n",
      "changed b.n",
    ]);
    expect(short({ a: { n: 1 }, b: { n: 1 } }, { a: shared, b: shared })).toEqual([]);
    expect(short({ a: { n: 2 }, b: { n: 3 } }, { a: shared, b: shared })).toEqual([
      "changed a.n",
      "changed b.n",
    ]);
  });

  it("says that a value changed when only one side holds itself, or each holds another", () => {
    const one: Record<string, unknown> = {};
    one.self = one;
    expect(short(one, { self: { self: 1 } })).toEqual(["changed self"]);
    expect(short({ self: { self: 1 } }, one)).toEqual(["changed self"]);
    const high: Record<string, unknown> = { a: {} };
    (high.a as Record<string, unknown>).up = high;
    const low: Record<string, unknown> = { a: {} };
    (low.a as Record<string, unknown>).up = low.a;
    expect(short(high, low)).toEqual(["changed a.up"]);
    // The very same thing needs no look inside.
    const onCircle = vi.fn();
    expect(short(one, one, { onCircle })).toEqual([]);
    expect(onCircle).not.toHaveBeenCalled();
  });

  it("goes only so deep, and says so", () => {
    const deep = (end: number) => {
      let value: unknown = end;
      for (let i = 0; i < 50_000; i++) value = i % 2 ? [value] : { a: value };
      return value;
    };
    const onCircle = vi.fn();
    expect(diffObjects(deep(1), deep(2), { onCircle })).toEqual([]);
    expect(onCircle).toHaveBeenCalledTimes(1);
  });

  it("knows things without keys by what they say of themselves", () => {
    class Amount {
      #cents: number;
      constructor(cents: number) {
        this.#cents = cents;
      }
      toJSON() {
        return this.#cents / 100;
      }
    }
    const pairs: [unknown, unknown][] = [
      [new Error("one"), new Error("two")],
      [/a/, /b/],
      [new URL("https://example.com/a"), new URL("https://example.com/b")],
      [new URLSearchParams("a=1"), new URLSearchParams("a=2")],
      [new Amount(100), new Amount(200)],
      [
        new Map<unknown, unknown>([
          [1, "a"],
          ["1", "b"],
        ]),
        new Map<unknown, unknown>([
          [1, "c"],
          ["1", "b"],
        ]),
      ],
      [new Map([[{ a: 1 }, 1]]), new Map([[{ a: 2 }, 1]])],
    ];
    for (const [x, y] of pairs) {
      expect(diffObjects({ x }, { x: y }).length, String(x)).toBeGreaterThan(0);
      expect(diffObjects({ x }, { x }, { same: true })[0]?.kind).toBe("same");
    }
    expect(short({ x: Object.create(null) }, { x: {} })).toEqual([]);
  });

  it("takes keys that every object has as keys like others", () => {
    const from = JSON.parse('{"__proto__": {"a": 1}, "constructor": 1, "n": -0}');
    const to = JSON.parse('{"__proto__": {"a": 2}, "toString": 1, "n": 0}');
    expect(short(from, to)).toEqual([
      "changed __proto__.a",
      "removed constructor",
      "added toString",
    ]);
    expect(({} as { a?: number }).a).toBeUndefined();
  });

  it("goes no further than to a hidden path, and names no list by what is hidden", () => {
    const hidden = (path: string[]) => path.at(-1) === "keys" || path.at(-1) === "email";
    expect(
      short({ keys: { sk_1: 1, sk_2: 2 }, n: 1 }, { keys: { sk_1: 1, sk_3: 2 }, n: 1 }, { hidden }),
    ).toEqual(["changed keys"]);
    expect(short({ keys: [1] }, { keys: [1] }, { hidden })).toEqual([]);
    expect(short({ keys: [1] }, { keys: [1] }, { hidden, same: true })).toEqual(["same keys"]);
    expect(
      short([{ email: "ana@example.com", n: 1 }], [{ email: "ana@example.com", n: 2 }], {
        hidden,
        listKey: "email",
      }),
    ).toEqual(["changed 0.n"]);
  });

  it("gives the places of what moved", () => {
    expect(diffObjects([a, b], [b, a], byId)).toEqual([
      { path: ["b"], kind: "moved", before: 1, after: 0 },
    ]);
  });
});

describe("plainValue", () => {
  it("gives a list and a moment as they are, and others as what they hold or say", () => {
    const list = [1];
    const moment = day("2027-01-01");
    expect(plainValue(list)).toBe(list);
    expect(plainValue(moment)).toBe(moment);
    expect(plainValue(null)).toBeNull();
    expect(plainValue(new Set([1, 2]))).toEqual([1, 2]);
    expect(plainValue(new Map([["a", 1]]))).toEqual({ a: 1 });
    expect(plainValue(/a/)).toBe("/a/");
    // An error with keys of its own is told by those.
    const error = Object.assign(new Error("no"), { code: 7 });
    expect(plainValue(error)).toBe(error);
  });
});

describe("writeEntry", () => {
  const written = (before: unknown, after: unknown, how: ObjectDiffOptions = {}) =>
    diffObjects(before, after, how).map((entry) => {
      const texts = writeEntry(entry, { before, after }, how);
      return [texts.before, texts.after];
    });

  it("writes lists and records like JSON, and leaves out what is hidden or ignored", () => {
    const how: ObjectDiffOptions = {
      listKey: "id",
      hidden: (path) => path.join(".") === "x.b.secret",
      ignore: (path) => path.at(-1) === "at",
    };
    const x = [
      { id: "a", secret: 1, at: 2 },
      { id: "b", secret: 3, t: "u", d: day("2027-01-01T00:00:00Z") },
    ];
    expect(written({}, { x }, how)).toEqual([
      [
        "undefined",
        '[{"id": "a", "secret": 1}, {"id": "b", "secret": •••, "t": "u", "d": 2027-01-01T00:00:00.000Z}]',
      ],
    ]);
  });

  it("writes no holder of a value again, whether its lists go by ids or by places", () => {
    for (const listKey of ["id", undefined]) {
      const whole: Record<string, unknown> = { password: "secret" };
      const item: Record<string, unknown> = { id: 7, whole };
      whole.items = [{ id: 1 }, item];
      const before = { items: [{ id: 1 }, { id: 7 }] };
      const texts = written(before, whole, { listKey });
      expect(texts).toEqual([
        ["undefined", "…"],
        ["undefined", "secret"],
      ]);
      expect(written({ items: [{ id: 1 }, { id: 7, whole: 1 }] }, whole, { listKey })[0]).toEqual([
        "1",
        "…",
      ]);
    }
  });

  it("finds the holder of a value in a list, by its id and by its place", () => {
    const item: Record<string, unknown> = { id: 7, inner: {} };
    (item.inner as Record<string, unknown>).up = item;
    const old = { id: 7, inner: { up: 1 } };
    const after = [{ id: 1 }, item];
    expect(written([old, { id: 1 }], after, { listKey: "id" }).at(-1)).toEqual(["1", "…"]);
    expect(written([{ id: 1 }, old], after)).toEqual([["1", "…"]]);
  });

  it("writes what has no text of its own, and no further than people read", () => {
    let deep: unknown = 1;
    for (let i = 0; i < 1000; i++) deep = [deep];
    const texts = written({}, { f: () => {}, none: day("no"), nothing: null, deep });
    expect(texts.slice(0, 3).map(([, text]) => text)).toEqual(["function", "Invalid Date", "null"]);
    expect(texts[3]?.[1]).toMatch(/^\[{100}…\]{100}$/);
  });

  it("puts in quotes and spells out only what would be missed", () => {
    expect(written({ a: "x", b: "y ", c: 5n }, { a: "z", b: "w", c: 6 })).toEqual([
      ["x", "z"],
      ['"y "', "w"],
      ["5", "6"],
    ]);
    expect(written({ a: 5n, b: "é" }, { a: "5", b: "e\u0301" })).toEqual([
      ["5n", '"5"'],
      ['"é"', '"e\\u0301"'],
    ]);
  });
});
