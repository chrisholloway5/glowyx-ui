import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { describe, expect, it } from "vitest";
import { type UseItemListOptions, useItemList } from "./use-item-list.js";

const list = <T,>(initial: readonly T[], options?: UseItemListOptions<T>) =>
  renderHook(() => useItemList(initial, options), { wrapper: StrictMode });

const keys = (items: readonly { key: string }[]) => items.map((item) => item.key);

describe("useItemList", () => {
  it("adds up three calls of one event", () => {
    const { result } = list(["a"]);
    act(() => {
      result.current.add("b");
      result.current.add("c", 0);
      result.current.remove(result.current.items[0]?.key as string);
    });
    expect(result.current.values).toEqual(["c", "b"]);
  });

  it("gives each entry a key of its own, also to equal values", () => {
    const { result } = list(["a", "a"]);
    act(() => void result.current.add("a"));
    expect(new Set(keys(result.current.items)).size).toBe(3);
  });

  it("keeps the keys through a move, and stops at the ends", () => {
    const { result } = list(["a", "b", "c"]);
    const [a, b, c] = keys(result.current.items);
    act(() => result.current.move(a as string, 99));
    expect(result.current.values).toEqual(["b", "c", "a"]);
    expect(keys(result.current.items)).toEqual([b, c, a]);
    act(() => result.current.move(a as string, -5));
    expect(keys(result.current.items)).toEqual([a, b, c]);
  });

  it("never changes what it was given", () => {
    const given: readonly { name: string; count: number }[] = Object.freeze([
      Object.freeze({ name: "Ada", count: 1 }),
    ]);
    const { result } = list(given);
    act(() => result.current.update(result.current.items[0]?.key as string, { count: 2 }));
    expect(result.current.values).toEqual([{ name: "Ada", count: 2 }]);
    expect(given).toEqual([{ name: "Ada", count: 1 }]);
    act(() =>
      result.current.update(result.current.items[0]?.key as string, (old) => ({
        ...old,
        count: old.count + 1,
      })),
    );
    expect(result.current.values[0]?.count).toBe(3);
  });

  it("changes a plain value as a whole", () => {
    const { result } = list(["a"]);
    act(() => result.current.update(result.current.items[0]?.key as string, () => "b"));
    expect(result.current.values).toEqual(["b"]);
  });

  it("toggles and finds by the id", () => {
    const { result } = list([{ id: "7", name: "Kim" }], { getKey: (person) => person.id });
    expect(result.current.items[0]?.key).toBe("7");
    expect(result.current.has({ id: "7", name: "another" })).toBe(true);
    let added: string | null = "";
    act(() => {
      added = result.current.add({ id: "7", name: "twice" });
    });
    expect(added).toBeNull();
    act(() => result.current.toggle({ id: "7", name: "another" }));
    expect(result.current.values).toEqual([]);
    act(() => result.current.toggle({ id: "8", name: "Ola" }));
    expect(keys(result.current.items)).toEqual(["8"]);
  });

  it("stops at max", () => {
    const { result } = list(["a"], { max: 2 });
    expect(result.current.full).toBe(false);
    let third: string | null = "";
    act(() => {
      result.current.add("b");
      third = result.current.add("c");
    });
    expect(third).toBeNull();
    expect(result.current.full).toBe(true);
    act(() => result.current.toggle("d"));
    expect(result.current.values).toEqual(["a", "b"]);
  });

  it("clears, and goes back to the first entries with their keys", () => {
    const { result } = list(["a", "b"]);
    const first = keys(result.current.items);
    act(() => result.current.clear());
    expect(result.current.values).toEqual([]);
    act(() => result.current.reset());
    expect(keys(result.current.items)).toEqual(first);
    act(() => result.current.reset(["b", "z"]));
    expect(result.current.values).toEqual(["b", "z"]);
    expect(result.current.items[0]?.key).toBe(first[1]);
  });

  it("hands out the same functions at every draw", () => {
    const { result } = list(["a"]);
    const before = result.current;
    act(() => void before.add("b"));
    for (const name of [
      "add",
      "update",
      "remove",
      "move",
      "toggle",
      "has",
      "clear",
      "reset",
    ] as const) {
      expect(result.current[name]).toBe(before[name]);
    }
  });
});
