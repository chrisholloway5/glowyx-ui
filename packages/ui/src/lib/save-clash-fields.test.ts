import { describe, expect, it } from "vitest";
import { joinFields } from "./save-clash-fields.js";

describe("joinFields", () => {
  const x = (base: unknown, mine: unknown, theirs: unknown) =>
    joinFields([{ name: "f", label: "F", base, mine, theirs }]);
  const joined = (value: unknown, from: string) => ({
    joined: [{ name: "f", value, from }],
    open: [],
  });
  const nothing = { joined: [], open: [] };

  it("has nine cases", () => {
    // Nothing changed; only theirs; only mine; both the same; both different.
    expect(x("a", "a", "a")).toEqual(nothing);
    expect(x("a", "a", "b")).toEqual(joined("b", "theirs"));
    expect(x("a", "b", "a")).toEqual(joined("b", "mine"));
    expect(x("a", "b", "b")).toEqual(joined("b", "both"));
    expect(x("a", "b", "c")).toEqual({ joined: [], open: ["f"] });
    // Empty before: one added, both added the same, both added differently, one cleared.
    expect(x(undefined, undefined, "b")).toEqual(joined("b", "theirs"));
    expect(x(null, "b", "b")).toEqual(joined("b", "both"));
    expect(x("", "b", "c")).toEqual({ joined: [], open: ["f"] });
    expect(x("a", "", "a")).toEqual(joined("", "mine"));
  });

  it("compares dates by time, and objects whatever the order of their keys", () => {
    expect(x(new Date(0), new Date(0), new Date(1)).joined[0]?.from).toBe("theirs");
    expect(x({ a: 1, b: [2] }, { b: [2], a: 1 }, { a: 1, b: [2] })).toEqual(nothing);
    expect(x({ a: 1 }, { a: 2 }, { a: 1 }).joined[0]?.from).toBe("mine");
    expect(x(new Set([1]), new Set([2]), new Set([1])).joined[0]?.from).toBe("mine");
    expect(x(null, undefined, null).joined[0]?.from).toBe("mine");
  });

  it("keeps a map by what is in it, and a list apart from an object", () => {
    expect(x(new Map([[1, 2]]), new Map([[1, 3]]), new Map([[1, 2]])).joined[0]?.from).toBe("mine");
    expect(x({ 0: 1 }, [1], { 0: 1 }).joined[0]?.from).toBe("mine");
  });

  it("takes an equal of the field", () => {
    const equal = (a: unknown, b: unknown) => String(a).toLowerCase() === String(b).toLowerCase();
    expect(
      joinFields([{ name: "f", label: "F", base: "a", mine: "A", theirs: "a", equal }]),
    ).toEqual(nothing);
  });
});
