import { act as drawn, render, renderHook } from "@testing-library/react";
import { StrictMode, Suspense, startTransition, useEffect, useState } from "react";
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
const icon = <b>1</b>;
const pair: [string, number][] = [["a", 1]];
const circle = () => {
  const value: { name: string; self?: unknown } = { name: "a" };
  value.self = value;
  return value;
};

const bare = (page: number) => Object.assign(Object.create(null), { page });

describe("sameContent", () => {
  it.each([
    ["numbers", 1, 1, true],
    ["NaN", Number.NaN, Number.NaN, true],
    ["the two zeros", 0, -0, false],
    ["number and text", 1, "1", false],
    ["null and an object", null, {}, false],
    ["an object and null", {}, null, false],
    ["objects without a prototype", bare(1), bare(1), true],
    ["empty objects", {}, {}, true],
    ["an object and a list", {}, [], false],
    ["keys in another order", { a: 1, b: 2 }, { b: 2, a: 1 }, true],
    ["a key more", { a: 1 }, { a: 1, b: undefined }, false],
    ["undefined under another key", { a: undefined }, { b: undefined }, false],
    ["lists", [1, [2, 3]], [1, [2, 3]], true],
    ["lists in another order", [1, 2], [2, 1], false],
    ["a list that goes on", [1], [1, 2], false],
    ["a list with nothing in it yet", new Array(2), [1, 2], false],
    ["dates", new Date(5), new Date(5), true],
    ["two bad dates", new Date("x"), new Date("y"), true],
    ["maps", new Map([["a", [1]]]), new Map([["a", [1]]]), true],
    [
      "maps with undefined under other keys",
      new Map([["a", undefined]]),
      new Map([["b", undefined]]),
      false,
    ],
    ["maps with other values", new Map([["a", 1]]), new Map([["a", 2]]), false],
    ["a map that goes on", new Map([["a", 1]]), new Map([...pair, ["b", 1]]), false],
    ["sets", new Set([1, 2]), new Set([2, 1]), true],
    ["a set that goes on", new Set([1]), new Set([1, 2]), false],
    ["sets of new objects", new Set([{}]), new Set([{}]), false],
    ["two of a class", new Money(1), new Money(1), false],
    ["one of a class", { money }, { money }, true],
    ["the same function", { act }, { act }, true],
    ["the same element", { icon }, { icon }, true],
    ["new elements", { icon: <b>1</b> }, { icon: <b>1</b> }, false],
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

const never = new Promise(() => {});
function Slow({ page }: { page: number }) {
  if (page > 2) throw never;
  return null;
}
let turn: (page: number) => void;
let drawAgain: () => void;
/** What each draw got, also one that is never shown. */
let drawnWith: { page: number }[] = [];
/** The pages after the second one never come, so a change to them waits. */
function Pages() {
  const [page, setPage] = useState(1);
  const [, setCount] = useState(0);
  turn = setPage;
  drawAgain = () => setCount((count) => count + 1);
  const query = useSteadyValue({ page });
  drawnWith.push(query);
  useEffect(() => run(query), [query]);
  return (
    <Suspense>
      <Slow page={page} />
    </Suspense>
  );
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

  it("stays the same while a change to another value waits to be shown", () => {
    run.mockReset();
    render(<Pages />);
    drawn(() => turn(2));
    drawn(() => startTransition(() => turn(3)));
    drawn(() => drawAgain());
    drawn(() => drawAgain());
    expect(run.mock.calls).toEqual([[{ page: 1 }], [{ page: 2 }]]);
  });

  it("gives a change that waits one object too, and the next one its own", () => {
    drawnWith = [];
    render(<Pages />);
    drawn(() => startTransition(() => turn(3)));
    drawn(() => startTransition(() => drawAgain()));
    drawn(() => startTransition(() => turn(4)));
    const of = (page: number) => new Set(drawnWith.filter((query) => query.page === page));
    expect(drawnWith.filter((query) => query.page === 3).length).toBeGreaterThan(1);
    expect(of(3).size).toBe(1);
    expect(of(4).size).toBe(1);
  });

  it("doesn't warn of a change that is meant", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = renderHook(({ page }) => useSteadyValue({ page, act }), {
      initialProps: { page: 1 as unknown },
    });
    rerender({ page: 2 });
    rerender({ page: act });
    rerender({ page: 3 });
    expect(warn).not.toHaveBeenCalled();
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

  it("warns when comparing is slow time after time, and not for one pause of the computer", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    let now = 0;
    let step = 2;
    vi.spyOn(performance, "now").mockImplementation(() => {
      now += step;
      return now;
    });
    const { rerender } = renderHook(() => useSteadyValue({ a: 1 }));
    rerender();
    step = 0;
    rerender();
    step = 2;
    rerender();
    rerender();
    expect(warn).not.toHaveBeenCalled();
    rerender();
    rerender();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("1 ms");
  });

  it("names a function or an element inside also where comparing is slow", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    let now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => {
      now += 2;
      return now;
    });
    const { rerender } = renderHook(() => useSteadyValue({ icon: <b>1</b> }));
    rerender();
    expect(warn.mock.calls[0]?.[0]).toContain("element");
  });

  it("says nothing in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = renderHook(() => useSteadyValue({ run: () => {} }));
    rerender();
    expect(warn).not.toHaveBeenCalled();
  });
});
