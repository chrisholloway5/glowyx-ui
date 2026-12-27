import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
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

const ids = (rows: readonly Sale[]): number[] => rows.map((row) => row.id);

function Dashboard() {
  const { count, total } = useCrossFilter(sales, dimensions, {
    defaultFilters: { region: { in: ["North"] } },
  });
  return <p>{`${count} of ${total}`}</p>;
}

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

  it("works out only what a filter changes", () => {
    const channel = vi.fn((row: Sale) => row.channel);
    const dims = { ...dimensions, channel: { value: channel } };
    const { result, rerender } = renderHook(() => useCrossFilter(sales, dims));
    act(() => result.current.setFilter("channel", { in: ["Shop"] }));
    const forPrice = result.current.rowsFor("price");
    channel.mockClear();
    // The chart whose range is dragged has no part in it.
    act(() => result.current.setFilter("price", { from: 100 }));
    expect(result.current.rowsFor("price")).toBe(forPrice);
    result.current.rowsFor("region");
    const calls = channel.mock.calls.length;
    rerender();
    result.current.rowsFor("region");
    result.current.rowsFor("region");
    expect(channel).toHaveBeenCalledTimes(calls);
  });

  it("keeps its answers when the same filters are written anew in each render", () => {
    const { result, rerender } = renderHook(() =>
      useCrossFilter(sales, dimensions, {
        filters: { region: { in: ["North"] }, price: { to: 200 } },
      }),
    );
    const { rows } = result.current;
    rerender();
    expect(result.current.rows).toBe(rows);
    expect(ids(rows)).toEqual([1]);
  });

  it("isn't misled by an owner that refuses", () => {
    const onFiltersChange = vi.fn();
    const { result } = renderHook(() =>
      useCrossFilter(sales, dimensions, { filters: {}, onFiltersChange }),
    );
    act(() => result.current.setFilter("region", { in: ["North"] }));
    act(() => result.current.setFilter("channel", { in: ["Shop"] }));
    expect(onFiltersChange).toHaveBeenLastCalledWith({ channel: { in: ["Shop"] } });
  });

  it("isn't broken by names that every object has", () => {
    const { result } = renderHook(() =>
      useCrossFilter(sales, dimensions, { defaultFilters: { constructor: { in: ["x"] } } }),
    );
    expect(result.current.count).toBe(5);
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
    const { result } = renderHook(() => useCrossFilter(sales, dimensions, { onFiltersChange }));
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
    const { result } = renderHook(() => useCrossFilter(sales, dimensions, { onFiltersChange }));
    act(() => result.current.setFilter("region", { in: ["North"] }));
    act(() => result.current.setFilter("region", { in: ["North"] }));
    expect(onFiltersChange).toHaveBeenCalledTimes(1);
    act(() => result.current.clear());
    act(() => result.current.clear());
    expect(onFiltersChange).toHaveBeenCalledTimes(2);
    expect(result.current.filters).toEqual({});
  });

  it("keeps the identity of what changes the filters, in StrictMode too", () => {
    const { result } = renderHook(() => useCrossFilter(sales, dimensions), { wrapper: StrictMode });
    const { setFilter, clear } = result.current;
    act(() => setFilter("region", { in: ["North"] }));
    expect(result.current).toMatchObject({ setFilter, clear });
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

  it("filters on a server too", () => {
    expect(renderToString(<Dashboard />)).toBe("<p>2 of 5</p>");
  });
});
