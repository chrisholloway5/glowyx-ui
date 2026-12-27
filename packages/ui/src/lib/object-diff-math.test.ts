import { describe, expect, it, vi } from "vitest";
import { diffObjects, type ObjectDiffOptions } from "./object-diff-math.js";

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
  });

  it("gives the places of what moved", () => {
    expect(diffObjects([a, b], [b, a], byId)).toEqual([
      { path: ["b"], kind: "moved", before: 1, after: 0 },
    ]);
  });
});
