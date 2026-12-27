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

  it("takes no change for one that is only written otherwise", () => {
    // A form makes "" of nothing, a text area "\n" of "\r\n", an input "40" of 40, and a Mac two signs of "é".
    for (const [before, after] of [
      [null, ""],
      [undefined, null],
      [[], null],
      ["a\r\nb", "a\nb"],
      ["Plan", "Plan "],
      ["Caf\u00e9", "Cafe\u0301"],
      [40, "40"],
      [new Date("2026-05-12"), "2026-05-12T00:00:00.000Z"],
      [new Set(["a", "b"]), new Set(["b", "a"])],
      [{ a: 1, b: undefined }, { a: 1 }],
    ]) {
      expect(x(before, after, "theirs")).toEqual(joined("theirs", "theirs"));
      expect(x(before, after, before)).toEqual(nothing);
    }
  });

  it("tells apart what looks alike and isn't", () => {
    class Money {
      #amount;
      constructor(amount: number) {
        this.#amount = amount;
      }
      get amount() {
        return this.#amount;
      }
    }
    for (const [one, other] of [
      [7, "007"],
      [0, null],
      [false, null],
      [Number.NaN, 1],
      [Number.POSITIVE_INFINITY, null],
      [new Date("x"), null],
      [
        ["a", "b"],
        ["b", "a"],
      ],
      ["a b", "a  b"],
      [new File(["1"], "a.txt"), new File(["22"], "a.txt")],
      [new Money(1), new Money(2)],
      [Object.create(null), { a: 1 }],
      [10n, 11n],
      [Symbol.for("a"), Symbol.for("b")],
      ["[1]", [1]],
    ]) {
      expect(x(one, other, one).joined[0]?.from).toBe("mine");
    }
  });

  it("stands a value that holds itself", () => {
    const ring: Record<string, unknown> = { a: 1 };
    ring.self = ring;
    expect(x(ring, ring, ring)).toEqual(nothing);
    expect(x(ring, { a: 1 }, ring).joined[0]?.from).toBe("mine");
  });
});
