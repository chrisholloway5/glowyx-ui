import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseDebouncedValueOptions, useDebouncedValue } from "./use-debounced-value.js";

interface Props<T> extends UseDebouncedValueOptions<T> {
  value: T;
  delay?: number | ((value: T) => number);
}

/** The hook, with every answer it gave. */
function watch<T>(initialProps: Props<T>) {
  const answers: T[] = [];
  const hook = renderHook(
    ({ value, delay = 300, ...options }: Props<T>) => {
      const answer = useDebouncedValue(value, delay, options);
      answers.push(answer);
      return answer;
    },
    { initialProps, wrapper: StrictMode },
  );
  return { ...hook, answers };
}

const pass = (ms: number) => act(() => vi.advanceTimersByTime(ms));

function Probe() {
  return useDebouncedValue("rose", 300);
}

describe("useDebouncedValue", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("changes once, after the pause", () => {
    const { result, rerender, answers } = watch({ value: "" });
    for (const value of ["r", "ro", "ros", "rose"]) {
      rerender({ value });
      pass(299);
    }
    expect(new Set(answers)).toEqual(new Set([""]));
    pass(1);
    expect(result.current).toBe("rose");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("takes a value without a delay over in the same render", () => {
    const delay = (text: string) => (text === "" ? 0 : 300);
    const { result, rerender, answers } = watch({ value: "rose", delay });
    answers.length = 0;
    rerender({ value: "", delay });
    expect(new Set(answers)).toEqual(new Set([""]));
    rerender({ value: "l", delay });
    expect(result.current).toBe("");
    pass(300);
    expect(result.current).toBe("l");
  });

  it("drops a wait when the value turns to one without a delay", () => {
    const delay = (text: string) => (text === "" ? 0 : 300);
    const { result, rerender } = watch({ value: "rose", delay });
    rerender({ value: "roses", delay });
    rerender({ value: "", delay });
    pass(1000);
    expect(result.current).toBe("");
  });

  it("renders nothing for a value that comes back in time", () => {
    const { rerender, answers } = watch({ value: "rose" });
    rerender({ value: "roses" });
    rerender({ value: "rose" });
    answers.length = 0;
    expect(vi.getTimerCount()).toBe(0);
    pass(1000);
    expect(answers).toEqual([]);
  });

  it("lets a value through at least every maxWait", () => {
    const { rerender, answers } = watch({ value: 0, maxWait: 1000 });
    for (let value = 1; value <= 24; value += 1) {
      rerender({ value, maxWait: 1000 });
      pass(100);
    }
    expect([...new Set(answers)]).toEqual([0, 10, 20]);
  });

  it("gives the change in progress a new delay", () => {
    const { result, rerender } = watch({ value: "a", delay: 300 });
    rerender({ value: "b", delay: 300 });
    pass(200);
    rerender({ value: "b", delay: 1000 });
    pass(799);
    expect(result.current).toBe("a");
    pass(1);
    expect(result.current).toBe("b");
    rerender({ value: "c", delay: 1000 });
    pass(500);
    rerender({ value: "c", delay: 200 });
    pass(0);
    expect(result.current).toBe("c");
  });

  it("isn't held up by other renders", () => {
    const { result, rerender } = watch({ value: "a" });
    rerender({ value: "b" });
    pass(200);
    rerender({ value: "b" });
    pass(100);
    expect(result.current).toBe("b");
  });

  it("accepts new but equal objects with isEqual, and keeps the first", () => {
    const isEqual = (a: { page: number }, b: { page: number }) => a.page === b.page;
    const first = { page: 1 };
    const { result, rerender } = watch({ value: first, isEqual });
    rerender({ value: { page: 1 }, isEqual });
    expect(vi.getTimerCount()).toBe(0);
    rerender({ value: { page: 2 }, isEqual });
    pass(200);
    rerender({ value: { page: 2 }, isEqual });
    expect(result.current).toBe(first);
    pass(100);
    expect(result.current).toEqual({ page: 2 });
  });

  it("warns once of an object that is made in each render, and not of real changes", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = watch<unknown>({ value: { page: 0 } });
    for (let page = 0; page < 60; page += 1) rerender({ value: { page } });
    for (let day = 1; day < 60; day += 1) rerender({ value: new Date(2026, 0, day) });
    expect(warn).not.toHaveBeenCalled();
    for (let time = 0; time < 60; time += 1) rerender({ value: { page: 1 } });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("isEqual");
  });

  it("doesn't loop over an object made in the render when there is no delay", () => {
    const { result } = renderHook(() => useDebouncedValue({ page: 1 }, 0));
    expect(result.current).toEqual({ page: 1 });
  });

  it("takes functions as values", () => {
    const one = () => 1;
    const two = () => 2;
    const { result, rerender } = watch({ value: one, delay: 100 });
    rerender({ value: two, delay: 100 });
    pass(100);
    expect(result.current).toBe(two);
  });

  it("doesn't turn a very long delay into none", () => {
    const { result, rerender } = watch({ value: "a", delay: 2 ** 40 });
    rerender({ value: "b", delay: 2 ** 40 });
    pass(60_000);
    expect(result.current).toBe("a");
  });

  it("leaves no timer behind", () => {
    const { rerender, unmount } = watch({ value: "a" });
    rerender({ value: "b" });
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("has the value at once on a server", () => {
    expect(renderToString(<Probe />)).toBe("rose");
  });
});
