import { render, renderHook } from "@testing-library/react";
import { StrictMode, useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sameContent, useSteadyValue } from "./use-steady-value.js";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

class Money {
  constructor(readonly cents: number) {}
}
const money = new Money(1);
const act = () => {};
const circle = () => {
  const value: { name: string; self?: unknown } = { name: "a" };
  value.self = value;
  return value;
};

describe("sameContent", () => {
  it.each([
    ["numbers", 1, 1, true],
    ["NaN", Number.NaN, Number.NaN, true],
    ["the two zeros", 0, -0, false],
    ["number and text", 1, "1", false],
    ["null and an object", null, {}, false],
    ["empty objects", {}, {}, true],
    ["an object and a list", {}, [], false],
    ["keys in another order", { a: 1, b: 2 }, { b: 2, a: 1 }, true],
    ["a key more", { a: 1 }, { a: 1, b: undefined }, false],
    ["lists", [1, [2, 3]], [1, [2, 3]], true],
    ["lists in another order", [1, 2], [2, 1], false],
    ["dates", new Date(5), new Date(5), true],
    ["two bad dates", new Date("x"), new Date("y"), true],
    ["maps", new Map([["a", [1]]]), new Map([["a", [1]]]), true],
    ["maps with other values", new Map([["a", 1]]), new Map([["a", 2]]), false],
    ["sets", new Set([1, 2]), new Set([2, 1]), true],
    ["sets of new objects", new Set([{}]), new Set([{}]), false],
    ["two of a class", new Money(1), new Money(1), false],
    ["one of a class", { money }, { money }, true],
    ["the same function", { act }, { act }, true],
    ["new functions", { act: () => {} }, { act: () => {} }, false],
    ["circles", circle(), circle(), true],
  ])("%s", (_, a, b, same) => {
    expect(sameContent(a, b)).toBe(same);
  });

  it("looks only as deep as asked", () => {
    expect(sameContent({ a: { b: 1 } }, { a: { b: 1 } }, 1)).toBe(false);
    expect(sameContent({ a: { b: 1 } }, { a: { b: 1 } }, 2)).toBe(true);
  });
});

const run = vi.fn();
function Page({ page }: { page: number }) {
  const query = useSteadyValue({ page, sort: ["name"] });
  useEffect(() => run(query), [query]);
  return null;
}

describe("useSteadyValue", () => {
  it("runs an effect once for ten equal objects, and again for another", () => {
    const view = render(<Page page={1} />, { wrapper: StrictMode });
    const before = run.mock.calls.length;
    for (let i = 0; i < 10; i++) view.rerender(<Page page={1} />);
    expect(run.mock.calls.length).toBe(before);
    view.rerender(<Page page={2} />);
    expect(run.mock.calls.length).toBe(before + 1);
    expect(run.mock.lastCall?.[0]).toEqual({ page: 2, sort: ["name"] });
  });

  it("takes your own equal", () => {
    const equal = (a: { id: number; at: number }, b: { id: number; at: number }) => a.id === b.id;
    const { result, rerender } = renderHook(({ at }) => useSteadyValue({ id: 1, at }, { equal }), {
      initialProps: { at: 1 },
    });
    const first = result.current;
    rerender({ at: 2 });
    expect(result.current).toBe(first);
  });

  it("draws a value that is never the same without going round in circles, and warns once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = renderHook(() => useSteadyValue({ run: () => {} }), {
      wrapper: StrictMode,
    });
    rerender();
    rerender();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("function");
  });

  it("warns when comparing is slow", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    let now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => {
      now += 2;
      return now;
    });
    const { rerender } = renderHook(() => useSteadyValue({ a: 1 }));
    rerender();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("1 ms");
  });

  it("says nothing in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = renderHook(() => useSteadyValue({ run: () => {} }));
    rerender();
    expect(warn).not.toHaveBeenCalled();
  });
});
