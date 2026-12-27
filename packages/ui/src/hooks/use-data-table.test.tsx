import { act, renderHook } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DataColumn, DataTableState } from "../lib/table-model.js";
import { type DataTableModel, type UseDataTableOptions, useDataTable } from "./use-data-table.js";

interface Order {
  id: string;
  customer: string;
  amount: number;
  status: "paid" | "late";
}

const names = ["Ana", "Ben", "Chloé", "Dev", "Eva"];
/** o1 to o25. The amounts go down, so that a sort shows. */
const orders: Order[] = Array.from({ length: 25 }, (_, i) => ({
  id: `o${i + 1}`,
  customer: names[i % 5] as string,
  amount: 250 - i * 10,
  status: i % 2 ? "late" : "paid",
}));
const columns: DataColumn<Order>[] = [
  { id: "customer", header: "Customer", sortable: true },
  { id: "amount", header: "Amount", sortable: true, filter: "number" },
  { id: "status", header: "Status", filter: "choice" },
];
const getRowId = (order: Order) => order.id;

type Options = Partial<UseDataTableOptions<Order>>;
const use = (options: Options = {}) =>
  renderHook(
    (props: Options) => useDataTable<Order>({ rows: orders, columns, getRowId, ...props }),
    { initialProps: options, wrapper: StrictMode },
  );
const shown = (table: DataTableModel<Order>) => table.pageRows.map(getRowId);

afterEach(() => vi.restoreAllMocks());

describe("useDataTable, its rows", () => {
  it("begins with the first ten rows as they came", () => {
    const { result } = use();
    expect(shown(result.current)).toEqual(orders.slice(0, 10).map(getRowId));
    expect(result.current).toMatchObject({ rowCount: 25, pageCount: 3, pageSelection: "none" });
    expect(result.current.visibleColumns).toEqual(columns);
  });

  it("goes to page 1 with a new filter, search or sort", () => {
    const { result } = use();
    const steps: ((table: DataTableModel<Order>) => void)[] = [
      (table) => table.setFilter("status", { operator: "is", value: ["paid"] }),
      (table) => table.setSearch("ana"),
      (table) => table.toggleSort("amount"),
      (table) => table.setFilters([]),
      (table) => table.clearFilters(),
    ];
    for (const step of steps) {
      act(() => result.current.setState({ pageSize: 2, page: 2 }));
      expect(result.current.state.page).toBe(2);
      act(() => step(result.current));
      expect(result.current.state.page).toBe(1);
    }
  });

  it("puts one condition on a column in the place of the last, and takes it away", () => {
    const { result } = use();
    act(() => {
      result.current.setFilter("status", { operator: "is", value: ["paid"] });
      result.current.setFilter("amount", { operator: "more", value: 200 });
      result.current.setFilter("status", { operator: "is", value: ["late"] });
    });
    expect(result.current.state.filters.map(({ field }) => field)).toEqual(["status", "amount"]);
    expect(shown(result.current)).toEqual(["o2", "o4"]);
    act(() => result.current.setFilter("status", null));
    expect(result.current.rowCount).toBe(5);
    act(() => result.current.clearFilters());
    expect(result.current.rowCount).toBe(25);
  });

  it("sorts upwards, downwards and not at all, and says which", () => {
    const { result } = use();
    const press = (column: string, add = false) => {
      let said: unknown;
      act(() => {
        said = result.current.toggleSort(column, { add });
      });
      return said;
    };
    expect(press("amount")).toEqual({ column: "amount", direction: "ascending" });
    expect(shown(result.current)[0]).toBe("o25");
    expect(press("amount")).toEqual({ column: "amount", direction: "descending" });
    expect(press("amount")).toEqual({ column: "amount", direction: null });
    expect(result.current.state.sort).toEqual([]);

    press("customer");
    press("amount", true);
    press("customer", true);
    expect(result.current.state.sort).toEqual([
      { column: "customer", direction: "descending" },
      { column: "amount", direction: "ascending" },
    ]);
    expect(shown(result.current)[0]).toBe("o25");
    press("amount");
    expect(result.current.state.sort).toEqual([{ column: "amount", direction: "descending" }]);
  });

  it("shows the last page that is left when rows go", () => {
    const { result, rerender } = use({ defaultState: { page: 3 } });
    expect(result.current.pageRows).toHaveLength(5);
    rerender({ rows: orders.slice(0, 12) });
    expect(result.current.state.page).toBe(2);
    expect(shown(result.current)).toEqual(["o11", "o12"]);
  });

  it("finds the page it was asked for once the rows are there", () => {
    const { result, rerender } = use({ rows: [], defaultState: { page: 3 } });
    expect(result.current.state.page).toBe(1);
    rerender({ rows: orders });
    expect(result.current.state.page).toBe(3);
  });

  it("keeps the first row in view when the page changes its size", () => {
    const { result } = use({ defaultState: { page: 3 } });
    expect(shown(result.current)[0]).toBe("o21");
    act(() => result.current.setPageSize(4));
    expect(result.current.state.page).toBe(6);
    expect(shown(result.current)).toContain("o21");
    act(() => result.current.setPageSize("all"));
    expect(result.current).toMatchObject({ pageCount: 1, state: { page: 1 } });
    expect(result.current.pageRows).toHaveLength(25);
  });

  it("takes any page, and goes to the nearest there is", () => {
    const { result } = use();
    for (const [asked, page] of [
      [99, 3],
      [-1, 1],
      [2.7, 2],
      [Number.NaN, 1],
    ] as const) {
      act(() => result.current.setPage(asked));
      expect(result.current.state.page).toBe(page);
    }
  });

  it("takes a page that only the new page size has, asked for in the same event", () => {
    const { result } = use();
    act(() => {
      result.current.setPageSize(5);
      result.current.setPage(5);
    });
    expect(shown(result.current)).toEqual(["o21", "o22", "o23", "o24", "o25"]);
  });

  it("goes by the first language of a list, as the browser gives it", () => {
    const rows = ["Zorn", "Ärlig"].map((customer) => ({
      ...(orders[0] as Order),
      id: customer,
      customer,
    }));
    const { result, rerender } = use({
      rows,
      locale: ["sv-SE", "en"],
      defaultState: { sort: [{ column: "customer", direction: "ascending" }] },
    });
    // In Swedish, Ä comes after Z.
    expect(shown(result.current)).toEqual(["Zorn", "Ärlig"]);
    const first = result.current;
    rerender({ rows, locale: ["sv-SE", "en"] });
    expect(result.current).toBe(first);
    rerender({ rows, locale: new Intl.Locale("de") });
    expect(shown(result.current)).toEqual(["Ärlig", "Zorn"]);
  });

  it("holds pinned rows on every page, as long as they match", () => {
    const { result } = use({ defaultState: { pageSize: 5 } });
    act(() => {
      result.current.pinRow("o9", "top");
      result.current.pinRow("o1", "bottom");
      result.current.setPage(2);
    });
    expect(shown(result.current)).toEqual(["o9", "o7", "o8", "o10", "o11", "o12", "o1"]);
    act(() => result.current.setFilter("status", { operator: "is", value: ["late"] }));
    expect(shown(result.current)).toEqual(["o2", "o4", "o6", "o8", "o10"]);
    act(() => result.current.clearFilters());
    act(() => result.current.pinRow("o9", null));
    expect(shown(result.current)).toEqual(["o2", "o3", "o4", "o5", "o6", "o1"]);
  });

  it("is one empty page without rows", () => {
    const { result } = use({ rows: [], selectionMode: "multiple" });
    expect(result.current).toMatchObject({
      pageRows: [],
      rowCount: 0,
      pageCount: 1,
      pageSelection: "none",
    });
  });
});

describe("useDataTable, selecting", () => {
  it("selects by id, through pages, sorts and new rows", () => {
    const { result, rerender } = use({ selectionMode: "multiple" });
    act(() => result.current.toggleRow("o2"));
    act(() => result.current.setPage(2));
    act(() => result.current.toggleRow(["o11", "o12"], true));
    act(() => result.current.toggleSort("amount"));
    expect(result.current.state.selected).toEqual(["o2", "o11", "o12"]);
    // Rows from a refetch are other objects.
    rerender({ selectionMode: "multiple", rows: orders.slice(1).map((order) => ({ ...order })) });
    expect(result.current.state.selected).toEqual(["o2", "o11", "o12"]);
    expect(result.current.isSelected(result.current.rows[0] as Order)).toBe(true);
    // A row that has gone is not selected any more.
    rerender({ selectionMode: "multiple", rows: orders.slice(5) });
    expect(result.current.state.selected).toEqual(["o11", "o12"]);
    act(() => result.current.clearSelection());
    expect(result.current.state.selected).toEqual([]);
  });

  it("selects one row at most, or none", () => {
    const { result, rerender } = use({ selectionMode: "single" });
    act(() => result.current.toggleRow("o2"));
    act(() => result.current.toggleRow("o3"));
    expect(result.current.state.selected).toEqual(["o3"]);
    act(() => result.current.toggleRow("o3"));
    expect(result.current.state.selected).toEqual([]);
    rerender({ selectionMode: "none" });
    act(() => result.current.toggleRow("o3"));
    expect(result.current.state.selected).toEqual([]);
  });

  it("selects the page, but not what can't be selected", () => {
    const { result } = use({
      selectionMode: "multiple",
      isRowSelectable: (order) => order.id !== "o1",
    });
    const press = () => {
      let said: unknown;
      act(() => {
        said = result.current.togglePage();
      });
      return said;
    };
    act(() => result.current.toggleRow(["o1", "o3"]));
    expect(result.current).toMatchObject({ pageSelection: "some", state: { selected: ["o3"] } });
    expect(result.current.isRowSelectable(orders[0] as Order)).toBe(false);
    expect(press()).toEqual({ selected: true, count: 8 });
    expect(result.current.pageSelection).toBe("all");
    expect(result.current.state.selected).toHaveLength(9);
    expect(press()).toEqual({ selected: false, count: 9 });
    expect(result.current.pageSelection).toBe("none");
  });

  it("selects all that match until the filter changes", () => {
    const { result } = use({ selectionMode: "multiple" });
    act(() => result.current.setFilter("status", { operator: "is", value: ["paid"] }));
    let said: unknown;
    act(() => {
      said = result.current.selectAllMatching();
    });
    expect(said).toEqual({ count: 13 });
    expect(result.current.state).toMatchObject({ allMatching: true });
    expect(result.current.state.selected).toHaveLength(13);
    act(() => result.current.toggleRow("o1"));
    expect(result.current.state).toMatchObject({ allMatching: false });
    expect(result.current.state.selected).toHaveLength(12);
    act(() => void result.current.selectAllMatching());
    act(() => result.current.clearFilters());
    expect(result.current.state.allMatching).toBe(false);
    expect(result.current.state.selected).toHaveLength(13);
  });
});

describe("useDataTable, columns and what is open", () => {
  const ids = (table: DataTableModel<Order>) => table.visibleColumns.map(({ id }) => id);

  it("hides, orders, pins and sizes columns", () => {
    const { result, rerender } = use();
    act(() => result.current.setOrder(["status", "amount"]));
    // One that isn't in the order stays behind the one it follows, here none.
    expect(ids(result.current)).toEqual(["customer", "status", "amount"]);
    act(() => result.current.pin("amount", "start"));
    act(() => result.current.pin("customer", "end"));
    expect(ids(result.current)).toEqual(["amount", "status", "customer"]);
    act(() => result.current.pin("amount", null));
    act(() => result.current.setHidden(["status", "customer", "gone"]));
    expect(ids(result.current)).toEqual(["amount"]);
    rerender({
      columns: columns.map((c) => (c.id === "customer" ? { ...c, hideable: false } : c)),
    });
    expect(ids(result.current)).toEqual(["amount", "customer"]);
    act(() => result.current.setWidth("amount", 120));
    act(() => result.current.setWidth("status", 80));
    act(() => result.current.setWidth("amount", null));
    expect(result.current.state.widths).toEqual({ status: 80 });
  });

  it("opens and closes", () => {
    const { result } = use();
    act(() => result.current.toggleExpanded("details:o1"));
    act(() => result.current.toggleExpanded("details:o1", true));
    act(() => result.current.toggleExpanded("o2"));
    expect(result.current.state.expanded).toEqual(["details:o1", "o2"]);
    act(() => result.current.toggleExpanded("details:o1"));
    expect(result.current.state.expanded).toEqual(["o2"]);
  });

  it("goes back to where it began", () => {
    const { result } = use({ defaultState: { pageSize: 5, search: "ana" } });
    const before = result.current.state;
    act(() => {
      result.current.setSearch("");
      result.current.setHidden(["status"]);
      result.current.setPage(3);
    });
    act(() => result.current.reset());
    expect(result.current.state).toEqual(before);
  });
});

describe("useDataTable, whose state it is", () => {
  it("leaves the slices in state to their owner, and holds the others", () => {
    const onStateChange = vi.fn();
    const { result, rerender } = use({ state: { search: "ana" }, onStateChange });
    expect(result.current.rowCount).toBe(5);
    act(() => result.current.setSearch("ben"));
    expect(result.current.state.search).toBe("ana");
    expect(onStateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: "ben", page: 1, pageSize: 10 }),
      "search",
    );
    act(() => result.current.setPageSize(2));
    expect(result.current.state.pageSize).toBe(2);
    rerender({ state: { search: "ben" }, onStateChange });
    expect(result.current.matchingRows.every(({ customer }) => customer === "Ben")).toBe(true);
  });

  it("goes to page 1 when the owner changes the search without it", () => {
    const { result, rerender } = use({ state: { search: "" } });
    act(() => result.current.setPage(3));
    rerender({ state: { search: "" } });
    expect(result.current.state.page).toBe(3);
    rerender({ state: { search: "ana" } });
    rerender({ state: { search: "" } });
    expect(result.current.state.page).toBe(1);
  });

  it("builds the second change in one event on the first", () => {
    const { result } = renderHook(() => {
      const [state, setState] = useState<DataTableState>();
      return useDataTable({
        rows: orders,
        columns,
        getRowId,
        selectionMode: "multiple",
        ...(state && { state }),
        onStateChange: setState,
      });
    });
    act(() => {
      result.current.toggleRow("o1");
      result.current.toggleRow("o2");
      result.current.setSearch("e");
      result.current.setPage(2);
    });
    expect(result.current.state).toMatchObject({ selected: ["o1", "o2"], search: "e" });
    act(() => {
      result.current.toggleRow("o1");
      result.current.toggleSort("amount");
      result.current.toggleSort("amount");
    });
    expect(result.current.state).toMatchObject({
      selected: ["o2"],
      sort: [{ column: "amount", direction: "descending" }],
    });
  });

  it("settles with a filter whose day is none", () => {
    const filters = () => [
      { id: "a", field: "amount", operator: "more" as const, value: new Date(Number.NaN) },
    ];
    const { result, rerender } = renderHook(() =>
      useDataTable({ rows: orders, columns, getRowId, state: { filters: filters() } }),
    );
    rerender();
    expect(result.current.state.page).toBe(1);
  });

  it("says nothing when it is asked for what it is", () => {
    const onStateChange = vi.fn();
    const { result } = use({ onStateChange });
    act(() => {
      result.current.setPage(1);
      result.current.setSearch("");
      result.current.setHidden([]);
      result.current.clearFilters();
      result.current.reset();
    });
    expect(onStateChange).not.toHaveBeenCalled();
  });

  it("sets the slices of a view and leaves the others", () => {
    const onStateChange = vi.fn();
    const { result } = use({ onStateChange, defaultState: { pageSize: 5, page: 2 } });
    act(() => result.current.setState({ search: "ana", hidden: ["status"] }));
    expect(onStateChange).toHaveBeenCalledTimes(1);
    expect(onStateChange.mock.calls[0]?.[1]).toBe("several");
    expect(result.current.state).toMatchObject({
      search: "ana",
      hidden: ["status"],
      pageSize: 5,
      page: 1,
    });
  });

  it("fills a state from an address or an older app up, slice by slice", () => {
    const old = {
      search: 7,
      page: "3",
      pageSize: Number.POSITIVE_INFINITY,
      sort: ["amount"],
      hidden: ["status"],
      pinned: { start: ["amount"] },
      widths: null,
      colour: "red",
    } as unknown as Partial<DataTableState>;
    for (const options of [{ state: old }, { defaultState: old }]) {
      const { state } = use(options).result.current;
      expect(state).toMatchObject({ search: "", page: 1, pageSize: 10, sort: [], widths: {} });
      expect(state).toMatchObject({ hidden: ["status"], pinned: { start: ["amount"], end: [] } });
      expect(state).not.toHaveProperty("colour");
    }
  });
});

describe("useDataTable, what stays the same", () => {
  it("is the same object when nothing changed, and its functions always are", () => {
    // As people write it: all of it made anew in every render.
    const again = (search = ""): Options => ({
      rows: [...orders],
      columns: columns.map((column) => ({ ...column })),
      getRowId: (order) => order.id,
      isRowSelectable: (order) => order.id !== "o3",
      selectionMode: "multiple",
      state: { search, filters: [], sort: [] },
    });
    const { result, rerender } = use(again());
    const first = result.current;
    rerender(again());
    expect(result.current).toBe(first);
    rerender(again("ana"));
    expect(result.current).not.toBe(first);
    expect(result.current.visibleColumns).toBe(first.visibleColumns);
    expect(result.current.state.widths).toBe(first.state.widths);
    for (const [name, value] of Object.entries(first)) {
      if (/^(set|toggle|clear|pin|reset|selectAll)/.test(name)) {
        expect(result.current[name as "reset"], name).toBe(value);
      }
    }
  });

  it("notices a column that draws something else", () => {
    const { result, rerender } = use();
    const first = result.current;
    const cell = () => "new";
    rerender({ columns: columns.map((column) => ({ ...column, cell })) });
    expect(result.current).not.toBe(first);
    expect(result.current.visibleColumns[0]?.cell).toBe(cell);
  });

  it("works when all of the columns are made in the render", () => {
    const { result } = renderHook(() =>
      useDataTable({
        rows: orders,
        columns: [{ id: "who", header: <b>Who</b>, value: (order) => order.customer }],
        getRowId: (order) => order.id,
      }),
    );
    act(() => result.current.setSearch("eva"));
    expect(result.current.rowCount).toBe(5);
  });
});

describe("useDataTable with a server", () => {
  const page = orders.slice(10, 15);

  it("neither searches, filters, sorts nor pages", () => {
    const { result } = use({
      mode: "server",
      rows: page,
      rowCount: 25,
      defaultState: { page: 3, pageSize: 5, search: "nobody" },
    });
    act(() => result.current.toggleSort("amount"));
    act(() => result.current.setFilter("status", { operator: "is", value: ["paid"] }));
    expect(result.current.pageRows).toEqual(page);
    expect(result.current).toMatchObject({ rowCount: 25, pageCount: 5 });
  });

  it("keeps the page it was asked for while nobody knows how many there are", () => {
    const { result, rerender } = use({ mode: "server", rows: [], defaultState: { page: 40 } });
    expect(result.current.state.page).toBe(40);
    expect(result.current.pageCount).toBeUndefined();
    act(() => result.current.setPage(41));
    expect(result.current.state.page).toBe(41);
    rerender({ mode: "server", rows: page, rowCount: 32 });
    expect(result.current.state.page).toBe(4);
  });

  it("keeps rows of other pages selected, and names no ids for all that match", () => {
    const options: Options = { mode: "server", selectionMode: "multiple", rowCount: 25 };
    const { result, rerender } = use({ ...options, rows: orders.slice(0, 5) });
    act(() => result.current.toggleRow("o1"));
    rerender({ ...options, rows: page });
    expect(result.current.state.selected).toEqual(["o1"]);
    let said: unknown;
    act(() => {
      said = result.current.selectAllMatching();
    });
    expect(said).toEqual({ count: 25 });
    expect(result.current.state).toMatchObject({ allMatching: true, selected: [] });
    expect(result.current.pageSelection).toBe("all");
    expect(result.current.isSelected(page[0] as Order)).toBe(true);
    // What is left are the other rows that people see.
    act(() => result.current.toggleRow("o11"));
    expect(result.current.state).toMatchObject({
      allMatching: false,
      selected: ["o12", "o13", "o14", "o15"],
    });
    act(() => void result.current.selectAllMatching());
    act(() => result.current.setSearch("a"));
    expect(result.current.state).toMatchObject({ allMatching: false, selected: [] });
  });
});

it("warns once of two rows with one id", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const rows = [...orders, { ...(orders[0] as Order), id: "o2" }];
  const { rerender } = use({ rows });
  rerender({ rows: [...rows, { ...(orders[0] as Order), id: "o2" }] });
  expect(warn).toHaveBeenCalledTimes(1);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('the id "o2"'));
});

function Names() {
  const { pageRows } = useDataTable({ rows: orders, columns, getRowId, defaultState: { page: 3 } });
  return pageRows.map(({ id }) => id).join();
}

it("renders on a server", () => {
  expect(renderToString(<Names />)).toBe("o21,o22,o23,o24,o25");
});

const letters = [
  { id: "evening", sent: new Date("2026-12-24T18:00:00Z") },
  { id: "noon", sent: new Date("2026-12-24T00:30:00Z") },
];
const sentColumn = [{ id: "sent", header: "Sent", filter: "date" as const }];
function Found() {
  const { pageRows } = useDataTable({
    rows: letters,
    columns: sentColumn,
    getRowId: ({ id }) => id,
    defaultState: {
      search: "dec",
      filters: [{ id: "a", field: "sent", operator: "is", value: "2026-12-24" }],
    },
  });
  return pageRows.map(({ id }) => id).join();
}

it("begins with the same rows on a server and in a browser of another zone", async () => {
  const zone = process.env.TZ;
  try {
    process.env.TZ = "Pacific/Honolulu";
    const page = document.createElement("div");
    page.innerHTML = renderToString(<Found />);
    expect(page.textContent).toBe("evening,noon");
    process.env.TZ = "Pacific/Auckland";
    const wrong = vi.fn();
    const root = await act(async () => hydrateRoot(page, <Found />, { onRecoverableError: wrong }));
    expect(wrong).not.toHaveBeenCalled();
    // From then on it is the reader's day.
    expect(page.textContent).toBe("noon");
    await act(async () => root.unmount());
  } finally {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  }
});
