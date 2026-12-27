import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { StrictMode } from "react";
import { describe, expect, it, vi } from "vitest";
import { type CrossFilters, useCrossFilter } from "./use-cross-filter.js";

interface Sale {
  id: number;
  region: string;
  channel: string;
  price: number | null;
}

const sales: Sale[] = [
  { id: 1, region: "North", channel: "Shop", price: 120 },
  { id: 2, region: "North", channel: "Web", price: 340 },
  { id: 3, region: "South", channel: "Shop", price: 80 },
  { id: 4, region: "South", channel: "Web", price: null },
  { id: 5, region: "East", channel: "Shop", price: 500 },
];

const dimensions = {
  region: { value: (row: Sale) => row.region },
  channel: { value: (row: Sale) => row.channel },
  price: { value: (row: Sale) => row.price },
};

const ids = (rows: Sale[]): number[] => rows.map((row) => row.id);

describe("useCrossFilter", () => {
  it("leaves a chart's own pick out, so that all its bars stay", () => {
    const { result } = renderHook(() => useCrossFilter(sales, dimensions));
    act(() => result.current.setFilter("region", { in: ["North"] }));
    expect(result.current.rowsFor("region").map((row) => row.region)).toEqual([
      "North",
      "North",
      "South",
      "South",
      "East",
    ]);
    expect(ids(result.current.rows)).toEqual([1, 2]);
  });

  it("shows the other charts only the rows that match", () => {
    const { result } = renderHook(() => useCrossFilter(sales, dimensions));
    act(() => result.current.setFilter("region", { in: ["North"] }));
    // The channel chart takes the region pick, and shows only the rows of the North.
    expect(result.current.rowsFor("channel").map((row) => row.channel)).toEqual(["Shop", "Web"]);

    act(() => result.current.setFilter("channel", { in: ["Shop"] }));
    expect(ids(result.current.rows)).toEqual([1]);
    // The channel chart leaves its own pick out, so both of its bars stay to pick.
    expect(result.current.rowsFor("channel").map((row) => row.channel)).toEqual(["Shop", "Web"]);
    expect(result.current.rowsFor("region").map((row) => row.region)).toEqual([
      "North",
      "South",
      "East",
    ]);
  });

  it("takes an empty list, and a range without any end, for no filter", () => {
    const { result } = renderHook(() => useCrossFilter(sales, dimensions));
    act(() => result.current.setFilter("region", { in: ["North"] }));
    act(() => result.current.setFilter("region", { in: [] }));
    expect(result.current.filters).toEqual({});
    expect(result.current.count).toBe(5);

    act(() => result.current.setFilter("price", { from: 100, to: 400 }));
    expect(ids(result.current.rows)).toEqual([1, 2]);
    act(() => result.current.setFilter("price", {}));
    expect(result.current.filters).toEqual({});
    expect(result.current.count).toBe(5);
  });

  it("holds both ends of a range", () => {
    const { result } = renderHook(() => useCrossFilter(sales, dimensions));
    act(() => result.current.setFilter("price", { from: 100 }));
    expect(ids(result.current.rows)).toEqual([1, 2, 5]);
    act(() => result.current.setFilter("price", { to: 200 }));
    expect(ids(result.current.rows)).toEqual([1, 3]);
    act(() => result.current.setFilter("price", { from: 100, to: 400 }));
    expect(ids(result.current.rows)).toEqual([1, 2]);
  });

  it("gives the same arrays while the rows and the filters stay the same", () => {
    const { result, rerender } = renderHook(() => useCrossFilter(sales, dimensions));
    const all = result.current.rows;
    const region = result.current.rowsFor("region");
    rerender();
    expect(result.current.rows).toBe(all);
    expect(result.current.rowsFor("region")).toBe(region);
    expect(result.current.rowsFor("region")).toBe(region);
  });

  it("filters each dimension once, and not once per chart or per render", () => {
    const region = vi.fn((row: Sale) => row.region);
    const channel = vi.fn((row: Sale) => row.channel);
    const dims = { region: { value: region }, channel: { value: channel } };
    const { result, rerender } = renderHook(() => useCrossFilter(sales, dims));
    act(() => result.current.setFilter("region", { in: ["North"] }));
    const seen = { region: region.mock.calls.length, channel: channel.mock.calls.length };

    // One pass over the rows for the channel chart, however many times it asks, and none for a
    // second render. The region chart's own pick is not read again for it.
    result.current.rowsFor("channel");
    result.current.rowsFor("channel");
    rerender();
    result.current.rowsFor("channel");
    expect(region).toHaveBeenCalledTimes(seen.region + 5);
    expect(channel).toHaveBeenCalledTimes(seen.channel);
  });

  it("changes only through the prop when the owner holds the filters", () => {
    const onFiltersChange = vi.fn();
    const { result, rerender } = renderHook(
      (props: { filters: CrossFilters }) =>
        useCrossFilter(sales, dimensions, { filters: props.filters, onFiltersChange }),
      { initialProps: { filters: {} } },
    );

    act(() => result.current.setFilter("region", { in: ["North"] }));
    expect(onFiltersChange).toHaveBeenCalledWith({ region: { in: ["North"] } });
    expect(result.current.filters).toEqual({});
    expect(result.current.count).toBe(5);

    rerender({ filters: { region: { in: ["North"] } } });
    expect(ids(result.current.rows)).toEqual([1, 2]);
    expect(result.current.rowsFor("channel").map((row) => row.channel)).toEqual(["Shop", "Web"]);
  });

  it("drops a row without a value only while its dimension is filtered", () => {
    const { result } = renderHook(() => useCrossFilter(sales, dimensions));
    expect(result.current.count).toBe(5);
    act(() => result.current.setFilter("price", { from: 0, to: 1000 }));
    expect(ids(result.current.rows)).toEqual([1, 2, 3, 5]);
    act(() => result.current.setFilter("price", { in: [120] }));
    expect(ids(result.current.rows)).toEqual([1]);
    act(() => result.current.setFilter("price", null));
    expect(result.current.count).toBe(5);
  });

  it("keeps a filter for a name that isn't there, and ignores it", () => {
    const { result } = renderHook(() => useCrossFilter(sales, dimensions));
    act(() => result.current.setFilter("colour", { in: ["red"] }));
    expect(result.current.filters).toEqual({ colour: { in: ["red"] } });
    expect(result.current.count).toBe(5);
    expect(result.current.rowsFor("colour")).toHaveLength(5);
  });

  it("keeps the filters when new rows come", () => {
    const { result, rerender } = renderHook((rows: Sale[]) => useCrossFilter(rows, dimensions), {
      initialProps: sales,
    });
    act(() => result.current.setFilter("region", { in: ["North"] }));
    rerender([...sales, { id: 6, region: "North", channel: "Shop", price: 10 }]);
    expect(result.current.filters).toEqual({ region: { in: ["North"] } });
    expect(ids(result.current.rows)).toEqual([1, 2, 6]);
    expect(result.current.total).toBe(6);
  });

  it("leaves an answer it has already given as it was", () => {
    const { result } = renderHook(() => useCrossFilter(sales, dimensions));
    const before = result.current.rowsFor("region");
    act(() => result.current.setFilter("channel", { in: ["Shop"] }));
    // The array a chart holds on to is not changed under it by a later pick.
    expect(ids(before)).toEqual([1, 2, 3, 4, 5]);
    expect(ids(result.current.rowsFor("region"))).toEqual([1, 3, 5]);
  });

  it("builds on the first of two changes in one event", () => {
    const onFiltersChange = vi.fn();
    const { result } = renderHook(() =>
      useCrossFilter(sales, dimensions, { onFiltersChange }),
    );
    act(() => {
      result.current.setFilter("region", { in: ["North"] });
      result.current.setFilter("channel", { in: ["Shop"] });
    });
    expect(ids(result.current.rows)).toEqual([1]);
    expect(onFiltersChange).toHaveBeenCalledTimes(2);
    expect(onFiltersChange).toHaveBeenLastCalledWith({
      region: { in: ["North"] },
      channel: { in: ["Shop"] },
    });
  });

  it("says nothing when a pick changes nothing", () => {
    const onFiltersChange = vi.fn();
    const { result } = renderHook(() =>
      useCrossFilter(sales, dimensions, { onFiltersChange }),
    );
    act(() => result.current.setFilter("region", { in: ["North"] }));
    act(() => result.current.setFilter("region", { in: ["North"] }));
    expect(onFiltersChange).toHaveBeenCalledTimes(1);
    act(() => result.current.clear());
    act(() => result.current.clear());
    expect(onFiltersChange).toHaveBeenCalledTimes(2);
    expect(result.current.filters).toEqual({});
  });

  it("keeps the identity of the functions it returns, in StrictMode too", () => {
    const { result, rerender } = renderHook(() => useCrossFilter(sales, dimensions), {
      wrapper: StrictMode,
    });
    const { rowsFor, setFilter, clear } = result.current;
    act(() => setFilter("region", { in: ["North"] }));
    rerender();
    expect(result.current.rowsFor).toBe(rowsFor);
    expect(result.current.setFilter).toBe(setFilter);
    expect(result.current.clear).toBe(clear);
    expect(ids(result.current.rows)).toEqual([1, 2]);
  });

  it("clears every filter at once", () => {
    const { result } = renderHook(() =>
      useCrossFilter(sales, dimensions, { defaultFilters: { region: { in: ["North"] } } }),
    );
    expect(ids(result.current.rows)).toEqual([1, 2]);
    act(() => result.current.clear());
    expect(result.current.filters).toEqual({});
    expect(result.current.count).toBe(5);
  });

  it("gives its first value on a server, and doesn't throw", () => {
    function Dashboard() {
      const { rows, rowsFor, count, total } = useCrossFilter(sales, dimensions);
      return (
        <div>
          <span>{count}</span>
          <span>{total}</span>
          <span>{rowsFor("region").length}</span>
          <span>{rows.length}</span>
        </div>
      );
    }
    expect(renderToString(<Dashboard />)).toBe(
      "<div><span>5</span><span>5</span><span>5</span><span>5</span></div>",
    );
  });
});
