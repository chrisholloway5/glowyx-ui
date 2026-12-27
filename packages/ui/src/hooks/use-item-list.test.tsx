import { act, render, renderHook, screen } from "@testing-library/react";
import { memo, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { type UseItemListOptions, type UseItemListReturn, useItemList } from "./use-item-list.js";

const list = <T,>(initial: readonly T[], options?: UseItemListOptions<T>) =>
  renderHook(() => useItemList(initial, options), { wrapper: StrictMode });

const keys = (items: readonly { key: string }[]) => items.map((item) => item.key);

const Topping = memo(function Topping({ has }: { has: (value: string) => boolean }) {
  return <output>{has("Olives") ? "in" : "out"}</output>;
});
let toppings: UseItemListReturn<string>;
function Pizza() {
  toppings = useItemList(["Basil"]);
  return <Topping has={toppings.has} />;
}

/** Shows the key of each entry, as an app does that ties a label to a field. */
function Keys() {
  return useItemList(["Basil", "Basil"]).items.map(({ key }) => <i key={key} id={key} />);
}

describe("useItemList", () => {
  it("gives the same keys on a server and in the browser", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(<Keys />);
    const ids = () => [...container.querySelectorAll("i")].map((entry) => entry.id);
    const before = ids();
    render(<Keys />, { container, hydrate: true });
    expect(before).toHaveLength(2);
    expect(ids()).toEqual(before);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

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
    for (const key of keys(result.current.items)) expect(key).toEqual(expect.any(String));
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

  it("changes only the entry it is told", () => {
    const { result } = list(["a", "b", "c"]);
    act(() => result.current.update(result.current.items[1]?.key as string, "z"));
    expect(result.current.values).toEqual(["a", "z", "c"]);
    act(() => result.current.update(result.current.items[2]?.key as string, () => "y"));
    expect(result.current.values).toEqual(["a", "z", "y"]);
  });

  it("puts parts only into plain objects, and takes anything else as a whole", () => {
    const bare = Object.assign(Object.create(null), { name: "Ada", count: 1 });
    const day = new Date(5);
    const { result } = list<unknown>([bare, new Date(1), [1], { name: "Kim" }]);
    act(() => {
      const [first, second, third, last] = keys(result.current.items) as [
        string,
        string,
        string,
        string,
      ];
      result.current.update(first, { count: 2 });
      result.current.update(second, day);
      result.current.update(third, { name: "Ola" });
      result.current.update(last, null as never);
    });
    expect(result.current.values).toEqual([{ name: "Ada", count: 2 }, day, { name: "Ola" }, null]);
    expect(result.current.values[1]).toBe(day);
  });

  it("isn't drawn again when nothing changes", () => {
    const { result } = list(["a", "b"]);
    const { items } = result.current;
    act(() => {
      result.current.update(items[0]?.key as string, "a");
      result.current.move(items[0]?.key as string, 0);
      result.current.move("unknown", 0);
      result.current.remove("unknown");
    });
    expect(result.current.items).toBe(items);
    act(() => result.current.clear());
    const none = result.current.items;
    act(() => result.current.clear());
    expect(result.current.items).toBe(none);
  });

  it("gives a second value with the same id a key of its own", () => {
    const twice = [
      { id: "7", name: "Kim" },
      { id: "7", name: "Kim again" },
    ];
    const { result } = list(twice, { getKey: (person) => person.id });
    const [first, second] = keys(result.current.items);
    expect(first).toBe("7");
    expect(second).not.toBe("7");
    // An entry keeps its key when its id changes, and the id is free for another one.
    act(() => result.current.reset([{ id: "7", name: "Kim" }]));
    act(() => result.current.update("7", { id: "8" }));
    act(() => void result.current.add({ id: "7", name: "Ola" }));
    expect(result.current.items.map(({ value }) => value.id)).toEqual(["8", "7"]);
    expect(new Set(keys(result.current.items)).size).toBe(2);
  });

  it("asks for the first values once, and takes a new max", () => {
    const first = vi.fn(() => ["a"]);
    const { result, rerender } = renderHook(({ max }) => useItemList(first, { max }), {
      initialProps: { max: 1 },
    });
    act(() => void result.current.add("b"));
    expect(result.current.values).toEqual(["a"]);
    rerender({ max: 2 });
    act(() => void result.current.add("b"));
    expect(result.current.values).toEqual(["a", "b"]);
    expect(first).toHaveBeenCalledTimes(1);
  });

  it("tells a part that is drawn only for something new what is in the list now", () => {
    render(<Pizza />);
    act(() => toppings.toggle("Olives"));
    expect(screen.getByRole("status").textContent).toBe("in");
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
    for (const name of ["add", "update", "remove", "move", "toggle", "clear", "reset"] as const) {
      expect(result.current[name]).toBe(before[name]);
    }
  });
});
