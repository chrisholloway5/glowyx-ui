import { act, renderHook } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type ChartRange,
  spanOfRows,
  type UseChartRangeOptions,
  useChartRange,
} from "./use-chart-range.js";

/** Thirty rows of an axis that counts them. */
const full = [0, 29] as const;

const setup = (options: Partial<UseChartRangeOptions> = {}) =>
  renderHook((props: Partial<UseChartRangeOptions>) => useChartRange({ full, ...props }), {
    initialProps: options,
  });

/** What must not compile. Never called: the typecheck reads it, and fails where an error is missing. */
export function Mistakes() {
  // @ts-expect-error the ends of the data are needed
  useChartRange({});
  // @ts-expect-error a range has two ends
  useChartRange({ full, defaultRange: [3] });
  // @ts-expect-error a date is no place on the axis
  useChartRange({ full, defaultRange: [new Date(0), new Date(1)] });
  const { range } = useChartRange({ full });
  // @ts-expect-error a range is read, not written
  if (range) range[0] = 1;
}

function Range() {
  return <p>{useChartRange({ full, defaultRange: [40, 3] }).range?.join(" to ")}</p>;
}

describe("useChartRange", () => {
  it("shows everything until a range is set, and again after a reset", () => {
    const { result } = setup();
    expect(result.current).toMatchObject({ range: null, isFull: true });
    act(() => result.current.set([3, 9]));
    expect(result.current).toMatchObject({ range: [3, 9], isFull: false });
    act(() => result.current.reset());
    expect(result.current).toMatchObject({ range: null, isFull: true });
  });

  it.each<[string, ChartRange, ChartRange]>([
    ["in order", [9, 3], [3, 9]],
    ["cut at the start", [-5, 9], [0, 9]],
    ["cut at the end", [20, 99], [20, 29]],
    ["open to the end", [20, Number.POSITIVE_INFINITY], [20, 29]],
    ["never shorter than three rows", [10, 10], [9, 11]],
    ["three rows at the start", [0, 0], [0, 2]],
    ["three rows at the end", [29, 29], [27, 29]],
    ["everything is null", [0, 29], null],
    ["more than everything is null", [-1, 30], null],
    ["beside the data is everything", [40, 50], null],
    ["no number is everything", [Number.NaN, 5], null],
  ])("keeps a range %s", (_, defaultRange, range) => {
    expect(setup({ defaultRange }).result.current.range).toEqual(range);
  });

  it("stops a dragged end at the other one, which stays", () => {
    const { result } = setup({ defaultRange: [10, 20] });
    act(() => result.current.set([19.5, 20]));
    expect(result.current.range).toEqual([18, 20]);
    act(() => result.current.set([26, 20]));
    expect(result.current.range).toEqual([18, 20]);
    act(() => result.current.set([18, 4]));
    expect(result.current.range).toEqual([18, 20]);
    act(() => result.current.set([18, 25]));
    expect(result.current.range).toEqual([18, 25]);
  });

  it("leaves the range alone when a pointer gives no number", () => {
    const onRangeChange = vi.fn();
    const { result } = setup({ defaultRange: [10, 20], onRangeChange });
    act(() => {
      result.current.set([Number.NaN, 20]);
      result.current.zoom(Number.NaN);
      result.current.zoom(0);
      result.current.zoom(-2);
      result.current.zoom(Number.POSITIVE_INFINITY);
      result.current.pan(Number.NaN);
    });
    expect(result.current.range).toEqual([10, 20]);
    expect(onRangeChange).not.toHaveBeenCalled();
  });

  it("zooms around a value, which keeps its place", () => {
    const { result } = setup({ defaultRange: [10, 20] });
    act(() => result.current.zoom(2, 12));
    expect(result.current.range).toEqual([11, 16]);
    act(() => result.current.zoom(0.5, 12));
    expect(result.current.range).toEqual([10, 20]);
    act(() => result.current.zoom(2));
    expect(result.current.range).toEqual([12.5, 17.5]);
  });

  it("zooms in to three rows and out to everything, and says nothing beyond", () => {
    const onRangeChange = vi.fn();
    const { result } = setup({ onRangeChange });
    for (let i = 0; i < 20; i++) act(() => result.current.zoom(1.5, 29));
    expect(result.current.range).toEqual([27, 29]);
    const calls = onRangeChange.mock.calls.length;
    expect(calls).toBeLessThan(9);
    act(() => result.current.zoom(1.5, 29));
    expect(onRangeChange).toHaveBeenCalledTimes(calls);
    for (let i = 0; i < 20; i++) act(() => result.current.zoom(0.5, 28));
    expect(result.current.range).toBeNull();
    expect(onRangeChange).toHaveBeenLastCalledWith(null);
  });

  it("pans by its own length and stops at an edge without squeezing", () => {
    const onRangeChange = vi.fn();
    const { result } = setup({ defaultRange: [10, 20], onRangeChange });
    act(() => result.current.pan(0.5));
    expect(result.current.range).toEqual([15, 25]);
    act(() => result.current.pan(1));
    expect(result.current.range).toEqual([19, 29]);
    act(() => result.current.pan(1));
    expect(onRangeChange).toHaveBeenCalledTimes(2);
    act(() => result.current.pan(-9));
    expect(result.current.range).toEqual([0, 10]);
  });

  it("keeps a dragged window at the edge until the pointer is back", () => {
    const { result } = setup({ defaultRange: [10, 20] });
    act(() => result.current.move(13));
    expect(result.current.range).toEqual([13, 23]);
    act(() => result.current.move(60));
    expect(result.current.range).toEqual([19, 29]);
    act(() => result.current.move(40));
    expect(result.current.range).toEqual([19, 29]);
    act(() => result.current.move(Number.NEGATIVE_INFINITY));
    expect(result.current.range).toEqual([0, 10]);
    act(() => result.current.move(Number.NaN));
    expect(result.current.range).toEqual([0, 10]);
  });

  it("does nothing with a pan or a move while everything shows", () => {
    const onRangeChange = vi.fn();
    const { result } = setup({ onRangeChange });
    act(() => result.current.pan(1));
    act(() => result.current.move(5));
    expect(result.current.range).toBeNull();
    expect(onRangeChange).not.toHaveBeenCalled();
  });

  it("goes on from the last step when several come before React renders", () => {
    const { result } = setup({ defaultRange: [0, 10] });
    act(() => {
      for (let i = 0; i < 5; i++) result.current.pan(0.1);
    });
    expect(result.current.range).toEqual([5, 15]);
  });

  it("gives the same functions and the same array until something changes", () => {
    const { result, rerender } = setup({ range: [3, 9] });
    const before = result.current;
    rerender({ range: [3, 9], full: [0, 29] });
    expect(result.current.range).toBe(before.range);
    for (const name of ["set", "zoom", "move", "pan", "reset"] as const)
      expect(result.current[name]).toBe(before[name]);
  });

  describe("held by the caller", () => {
    it("changes only through its prop", () => {
      const onRangeChange = vi.fn();
      const { result, rerender } = setup({ range: [3, 9], onRangeChange });
      act(() => result.current.set([5, 12]));
      expect(onRangeChange).toHaveBeenCalledExactlyOnceWith([5, 12]);
      expect(result.current.range).toEqual([3, 9]);
      // The refused range isn't what the next step goes on from.
      act(() => result.current.pan(0.5));
      expect(onRangeChange).toHaveBeenLastCalledWith([6, 12]);
      rerender({ range: [6, 12], onRangeChange });
      expect(result.current.range).toEqual([6, 12]);
      rerender({ range: null, onRangeChange });
      expect(result.current.range).toBeNull();
    });

    it("asks to move on with new rows, once for each", () => {
      const onRangeChange = vi.fn();
      const { result, rerender } = setup({ range: [20, 29], onRangeChange });
      rerender({ range: [20, 29], onRangeChange, full: [0, 30] });
      expect(result.current.range).toEqual([20, 29]);
      expect(onRangeChange).toHaveBeenCalledExactlyOnceWith([21, 30]);
      rerender({ range: [20, 29], onRangeChange, full: [0, 30] });
      expect(onRangeChange).toHaveBeenCalledTimes(1);
    });

    it("leaves a range alone that the caller moves together with the data", () => {
      const onRangeChange = vi.fn();
      const { result, rerender } = setup({ range: [20, 29], onRangeChange });
      rerender({ range: [25, 34], onRangeChange, full: [0, 34] });
      expect(result.current.range).toEqual([25, 34]);
      expect(onRangeChange).not.toHaveBeenCalled();
    });

    it("follows new rows when the caller agrees", () => {
      const { result, rerender } = renderHook(
        ({ rows }) => {
          const [range, onRangeChange] = useState<ChartRange>([20, 29]);
          return useChartRange({ range, onRangeChange, full: [0, rows - 1] });
        },
        { initialProps: { rows: 30 }, wrapper: StrictMode },
      );
      for (let rows = 31; rows <= 40; rows++) rerender({ rows });
      expect(result.current.range).toEqual([30, 39]);
    });
  });

  describe("when the data changes", () => {
    it("moves a range at the latest edge on with new rows, and no other", () => {
      const onRangeChange = vi.fn();
      const { result, rerender } = setup({ defaultRange: [20, 29], onRangeChange });
      rerender({ full: [0, 34], onRangeChange });
      expect(result.current.range).toEqual([25, 34]);
      expect(onRangeChange).toHaveBeenCalledExactlyOnceWith([25, 34]);
      act(() => result.current.pan(-0.5));
      expect(result.current.range).toEqual([20.5, 29.5]);
      rerender({ full: [0, 40], onRangeChange });
      expect(result.current.range).toEqual([20.5, 29.5]);
      expect(onRangeChange).toHaveBeenCalledTimes(2);
    });

    it("gives a range back whole after a filter took its last rows out for a while", () => {
      const onRangeChange = vi.fn();
      const { result, rerender } = setup({ defaultRange: [20, 29], onRangeChange });
      rerender({ full: [0, 25], onRangeChange });
      expect(result.current.range).toEqual([20, 25]);
      rerender({ full, onRangeChange });
      expect(result.current.range).toEqual([20, 29]);
      expect(onRangeChange).not.toHaveBeenCalled();
      // From here on it is at the edge again.
      rerender({ full: [0, 30], onRangeChange });
      expect(result.current.range).toEqual([21, 30]);
    });

    it("keeps showing everything when everything showed", () => {
      const { result, rerender } = setup();
      rerender({ full: [0, 99] });
      expect(result.current.range).toBeNull();
    });

    it("never draws the new rows with the old range", () => {
      const drawn: (readonly [number, ChartRange])[] = [];
      const { rerender } = renderHook(
        ({ last }) => {
          const { range } = useChartRange({ full: [0, last], defaultRange: [20, 29] });
          drawn.push([last, range]);
        },
        { initialProps: { last: 29 } },
      );
      rerender({ last: 30 });
      // The last call for a render is the one that React keeps.
      expect(drawn.at(-1)).toEqual([30, [21, 30]]);
    });

    it("goes with a window of time whose old rows drop out", () => {
      const { result, rerender } = setup({ full: [1000, 2000], defaultRange: [1200, 1300] });
      rerender({ full: [1250, 2250] });
      expect(result.current.range).toEqual([1250, 1300]);
      rerender({ full: [1400, 2400] });
      expect(result.current.range).toBeNull();
    });

    it("shows everything, and says so, once the data no longer meets the range", () => {
      const onRangeChange = vi.fn();
      const { result, rerender } = setup({ defaultRange: [20, 25], onRangeChange });
      rerender({ full: [0, 9], onRangeChange });
      expect(result.current.isFull).toBe(true);
      expect(onRangeChange).toHaveBeenCalledExactlyOnceWith(null);
      // It is gone for good: other data doesn't bring it back.
      rerender({ full, onRangeChange });
      expect(result.current.isFull).toBe(true);
    });

    it("waits for data that isn't there yet, or not for a moment", () => {
      const onRangeChange = vi.fn();
      const { result, rerender } = setup({
        full: [0, 0],
        defaultRange: [20, 29],
        onRangeChange,
      });
      expect(result.current.range).toBeNull();
      rerender({ full, onRangeChange });
      expect(result.current.range).toEqual([20, 29]);
      rerender({ full: [0, -1], onRangeChange });
      expect(result.current.range).toBeNull();
      expect(onRangeChange).not.toHaveBeenCalled();
      rerender({ full: [0, 30], onRangeChange });
      expect(result.current.range).toEqual([21, 30]);
      // A reset counts also while there is nothing to see.
      rerender({ full: [0, 0], onRangeChange });
      act(() => result.current.reset());
      rerender({ full: [0, 30], onRangeChange });
      expect(result.current.range).toBeNull();
    });
  });

  it.each([
    ["no rows", [0, -1]],
    ["one row", [0, 0]],
    ["places that are no numbers", [Number.NaN, Number.NaN]],
    ["places without an end", [Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY]],
    ["a distance no number can hold", [-Number.MAX_VALUE, Number.MAX_VALUE]],
  ] as const)("has nothing to zoom into with %s", (_, ends) => {
    const { result } = setup({ full: ends, defaultRange: [0, 0] });
    act(() => {
      result.current.zoom(2);
      result.current.pan(1);
      result.current.set([0, 1]);
      result.current.reset();
    });
    expect(result.current.range).toBeNull();
  });

  it.each([
    ["below zero", [-300, -100], 2],
    ["huge", [1e300, 3e300], 1e298],
    ["tiny", [1e-300, 3e-300], 1e-302],
    ["milliseconds of a year", [1.76e12, 1.76e12 + 3.15e10], 2 * 86_400_000],
    ["without a shortest span", [0, 1], 0],
  ] as const)("stays inside data that is %s, whatever is done", (_, ends, minSpan) => {
    const { result } = setup({ full: ends, minSpan });
    const [lo, hi] = ends;
    for (let i = 0; i < 200; i++) {
      act(() => {
        // Zooms in more than out, around a place that wanders.
        if (i % 3 === 2) result.current.pan((i % 7) - 3);
        else result.current.zoom(i % 4 === 0 ? 0.7 : 1.6, lo + ((hi - lo) * (i % 11)) / 10);
      });
      const [from, to] = result.current.range ?? ends;
      expect(from, `step ${i}`).toBeGreaterThanOrEqual(lo);
      expect(to, `step ${i}`).toBeLessThanOrEqual(hi);
      expect(to - from, `step ${i}`).toBeGreaterThan(minSpan * (1 - 1e-6));
    }
  });

  it("reaches rows a few milliseconds apart in a year, and moves among them", () => {
    const start = 1.76e12;
    const { result } = setup({ full: [start, start + 3.15e10], minSpan: 2 });
    for (let i = 0; i < 80; i++) act(() => result.current.zoom(1.5, start + 1e10));
    const [from, to] = result.current.range as [number, number];
    expect(to - from).toBeCloseTo(2, 2);
    act(() => result.current.pan(1));
    expect(result.current.range?.[0]).toBeCloseTo(to, 2);
  });

  it("finds the middle of places whose sum no number can hold", () => {
    const { result } = setup({ full: [1e308, 1.6e308], minSpan: 1e306 });
    act(() => result.current.zoom(2));
    expect((result.current.range?.[0] as number) / 1e308).toBeCloseTo(1.15, 9);
    act(() => result.current.set([1.3e308, 1.3e308]));
    expect((result.current.range?.[0] as number) / 1e308).toBeCloseTo(1.295, 9);
  });

  it("follows from the edge also where numbers aren't exact", () => {
    const { result, rerender } = setup({ full: [0.1, 0.7], minSpan: 0.01 });
    act(() => result.current.zoom(3, 0.7));
    act(() => result.current.pan(-0.3));
    act(() => result.current.pan(5));
    rerender({ full: [0.1, 0.8], minSpan: 0.01 });
    expect(result.current.range?.[1]).toBe(0.8);
  });

  describe("in words", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });
    const textOf = (range: ChartRange) =>
      range ? `${range[0]} to ${range[1]}, ${range[1] - range[0] + 1} of 30` : "All 30";
    const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

    it("says the range once it has rested, not at each step", () => {
      const { result } = setup({ defaultRange: [0, 9], textOf });
      wait(1000);
      expect(result.current.announcement).toBe("");
      act(() => result.current.set([2, 11]));
      wait(400);
      act(() => result.current.set([4, 13]));
      wait(499);
      expect(result.current.announcement).toBe("");
      wait(1);
      expect(result.current.announcement).toBe("4 to 13, 10 of 30");
      act(() => result.current.reset());
      wait(500);
      expect(result.current.announcement).toBe("All 30");
    });

    it("is silent when the data moves the range", () => {
      const { result, rerender } = setup({ defaultRange: [20, 29], textOf });
      rerender({ full: [0, 35], textOf });
      wait(1000);
      expect(result.current.range).toEqual([26, 35]);
      expect(result.current.announcement).toBe("");
    });

    it("leaves no timer behind", () => {
      const { result, unmount } = setup({ textOf });
      act(() => result.current.zoom(2));
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it("renders on a server", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(renderToString(<Range />)).toBe("<p>3 to 29</p>");
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

describe("spanOfRows", () => {
  it("is the shortest stretch that three neighbours take", () => {
    expect(spanOfRows([0, 1, 2, 3])).toBe(2);
    expect(spanOfRows([0, 10, 30, 35, 40, 90])).toBe(10);
    expect(spanOfRows([-9, -5, -4], 2)).toBe(1);
  });

  it("counts a place once and a missing one not at all", () => {
    expect(spanOfRows([5, 5, 5, null, 7, Number.NaN, 7, 12])).toBe(7);
  });

  it("is endless with too few rows, so that there is nothing to zoom into", () => {
    for (const places of [[], [1], [1, 2], [4, 4, 4, 4]])
      expect(spanOfRows(places)).toBe(Number.POSITIVE_INFINITY);
    const { result } = setup({ full: [1, 2], minSpan: spanOfRows([1, 2]) });
    act(() => result.current.zoom(2));
    expect(result.current.range).toBeNull();
  });

  it("reads 100,000 rows in a few milliseconds", () => {
    const places = Array.from({ length: 100_000 }, (_, i) => i * 60_000);
    let best = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 5; i++) {
      const start = performance.now();
      expect(spanOfRows(places)).toBe(120_000);
      best = Math.min(best, performance.now() - start);
    }
    // About 2 ms on a quiet machine. The best of five, since others work on it too.
    expect(best).toBeLessThan(50);
  });
});
