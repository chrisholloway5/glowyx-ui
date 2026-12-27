import { createElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import {
  arrangeColumns,
  columnField,
  columnGroups,
  columnLabel,
  compareValues,
  type DataColumn,
  type DataTableState,
  defaultTableState,
  facetCounts,
  filterRows,
  leafColumns,
  pageCountOf,
  pageRows,
  searchRows,
  sortRows,
  type TableFeature,
} from "./table-model.js";

interface Order {
  id: string;
  customer: string | null;
  total: number | null;
  status: string;
  due: Date | null;
  tags?: string[];
}

const orders: readonly Order[] = [
  { id: "item 10", customer: "Émile", total: 1200, status: "paid", due: new Date(2026, 11, 24) },
  { id: "item 9", customer: "Zoe", total: null, status: "late", due: new Date(Number.NaN) },
  { id: "item 1", customer: "eva", total: 90.5, status: "paid", due: new Date(2026, 0, 3) },
  { id: "item 2", customer: null, total: Number.NaN, status: "open", due: null },
  { id: "item 3", customer: "  ", total: -4, status: "late", due: new Date(2025, 5, 1) },
];

const columns: readonly DataColumn<Order>[] = [
  { id: "id", header: "Order", rowHeader: true },
  { id: "customer", header: "Customer", filter: "text" },
  {
    id: "money",
    header: "Money",
    columns: [{ id: "total", header: "Total", value: (row) => row.total, filter: "number" }],
  },
  { id: "status", header: "Status", filter: "choice" },
  { id: "due", header: "Due", filter: "date" },
];

const ids = (rows: readonly Order[]) => rows.map((row) => row.id.slice(5)).join(" ");
const by = (column: string, direction: "ascending" | "descending" = "ascending") => [
  { column, direction },
];
const where = (field: string, operator: string, value?: unknown) => [
  { id: "1", field, operator, value },
];

describe("sortRows", () => {
  it("puts empties last in both directions", () => {
    expect(ids(sortRows(orders, columns, by("total")))).toBe("3 1 10 9 2");
    expect(ids(sortRows(orders, columns, by("total", "descending")))).toBe("10 1 3 9 2");
    expect(ids(sortRows(orders, columns, by("customer")))).toBe("10 1 9 2 3");
    expect(ids(sortRows(orders, columns, by("customer", "descending")))).toBe("9 1 10 2 3");
    expect(ids(sortRows(orders, columns, by("due", "descending")))).toBe("10 1 3 9 2");
  });

  it("sorts numbers inside text by value", () => {
    expect(ids(sortRows(orders, columns, by("id")))).toBe("1 2 3 9 10");
  });

  it("leaves the array it is given alone, sorted or not", () => {
    const before = [...orders];
    expect(sortRows(orders, columns, [])).not.toBe(orders);
    sortRows(orders, columns, by("id"));
    expect(orders).toEqual(before);
  });

  it("goes on to the next column where the first is equal, and then keeps the order", () => {
    const sort = [...by("status"), ...by("total", "descending")];
    expect(ids(sortRows(orders, columns, sort))).toBe("3 9 2 10 1");
    expect(ids(sortRows(orders, columns, by("status", "descending")))).toBe("10 1 2 9 3");
  });

  it("takes an order of its own, with empties last still", () => {
    const steps = ["low", "medium", "high"];
    const rows = ["high", null, "low", "medium"].map((priority) => ({ priority }));
    const priority: DataColumn<{ priority: string | null }> = {
      id: "priority",
      header: "Priority",
      sortable: (a, b) => steps.indexOf(a.priority ?? "") - steps.indexOf(b.priority ?? ""),
    };
    const sorted = (direction: "ascending" | "descending") =>
      sortRows(rows, [priority], by("priority", direction)).map((row) => row.priority);
    expect(sorted("ascending")).toEqual(["low", "medium", "high", null]);
    expect(sorted("descending")).toEqual(["high", "medium", "low", null]);
  });

  it("uses an order of its own where the column reads nothing", () => {
    const name: DataColumn<{ first: string }> = {
      id: "name",
      header: "Name",
      sortable: (a, b) => a.first.localeCompare(b.first),
    };
    const rows = [{ first: "b" }, { first: "a" }];
    expect(sortRows(rows, [name], by("name"))).toEqual([{ first: "a" }, { first: "b" }]);
  });

  it("ignores a column that is gone", () => {
    expect(sortRows(orders, columns, [...by("gone"), ...by("id")])[0]?.id).toBe("item 1");
  });

  it("sorts 10,000 rows quickly", () => {
    const rows = Array.from({ length: 10_000 }, (_, i) => ({
      name: `Item ${(i * 7919) % 10_007}`,
    }));
    const name = [{ id: "name", header: "Name" }];
    sortRows(rows.slice(0, 1000), name, by("name"));
    const start = performance.now();
    const sorted = sortRows(rows, name, by("name"));
    const took = performance.now() - start;
    expect(sorted[0]?.name).toBe("Item 0");
    // 50 ms on a quiet machine. This one may be busy.
    expect(took).toBeLessThan(500);
  });
});

describe("compareValues", () => {
  it("compares by size, by the language, and has one order for a mixed column", () => {
    const mixed = ["b", 2, null, true, new Date(5), "a", Number.NaN, 1.5, ""];
    expect([...mixed].sort((a, b) => compareValues(a, b))).toEqual([
      true,
      1.5,
      2,
      new Date(5),
      "a",
      "b",
      null,
      Number.NaN,
      "",
    ]);
    expect(compareValues("ä", "z")).toBeLessThan(0);
    expect(compareValues("ä", "z", { locale: "sv" })).toBeGreaterThan(0);
  });
});

describe("filterRows", () => {
  it("asks for any of the values on one column, and for all of the columns", () => {
    const paidOrLate = where("status", "is", ["paid", "late"]);
    expect(ids(filterRows(orders, columns, paidOrLate))).toBe("10 9 1 3");
    const both = [...paidOrLate, ...where("total", "more", 100)];
    expect(ids(filterRows(orders, columns, both))).toBe("10");
  });

  it("ignores a column that is gone or can't be filtered, and half a condition", () => {
    for (const filters of [
      where("gone", "is", 1),
      where("id", "is", "x"),
      where("total", "more"),
    ]) {
      expect(filterRows(orders, columns, filters)).toHaveLength(5);
    }
  });

  it("takes the parts of a field, and never another id", () => {
    const tags: DataColumn<Order> = {
      id: "tags",
      header: "Tags",
      filter: { id: "other", kind: "choice", multiple: true, value: (row) => row.tags },
    };
    const rows = [{ ...orders[0], tags: ["new", "vip"] } as Order, orders[1] as Order];
    expect(columnField(tags)?.id).toBe("tags");
    expect(filterRows(rows, [tags], where("tags", "include", ["vip"]))).toEqual([rows[0]]);
    expect([...facetCounts(rows, [tags], {}, "tags")]).toEqual([
      ["new", 1],
      ["vip", 1],
      ["", 1],
    ]);
  });
});

describe("searchRows", () => {
  it.each([
    ["1200", "10"],
    ["1,200", "10"],
    ["90.5", "1"],
    ["2026-12-24", "10"],
    ["dec 24", "10"],
    ["emile", "10"],
    ["EVA paid", "1"],
    ["  ", "10 9 1 2 3"],
    ["eva late", ""],
    // The end of one cell and the start of the next are no word.
    ["10emile", ""],
  ])("“%s” finds %s", (search, found) => {
    expect(ids(searchRows(orders, columns, search))).toBe(found);
  });

  it("writes numbers in the language it is given, and leaves out what isn't searched", () => {
    expect(ids(searchRows(orders, columns, "1.200", { locale: "de" }))).toBe("10");
    const quiet = columns.map((column) => ({ ...column, searchable: column.id !== "status" }));
    expect(searchRows(orders, quiet, "paid")).toEqual([]);
  });

  it("finds a day that is stored as text by how it is written", () => {
    const rows = [{ due: "2026-12-24" }, { due: "2026-01-03T10:00:00Z" }];
    const due = { id: "due", header: "Due" };
    expect(searchRows(rows, [{ ...due, filter: "date" }], "jan 3")).toEqual([rows[1]]);
    expect(searchRows(rows, [due], "jan 3")).toEqual([]);
    expect(searchRows(rows, [due], "2026-01")).toEqual([rows[1]]);
  });

  it("doesn't fail on a row that holds an object, or on no row at all", () => {
    const rows = [{ id: { deep: 1 } }, null] as unknown as Order[];
    expect(searchRows(rows, [{ id: "id", header: "Id" }], "object")).toEqual([]);
  });
});

describe("pageRows", () => {
  it("gives a page, the last one for a page past the end, and all", () => {
    const at = (page: number, pageSize: number | "all") =>
      ids(pageRows(orders, { page, pageSize }));
    expect(at(1, 2)).toBe("10 9");
    expect(at(3, 2)).toBe("3");
    expect(at(9, 2)).toBe("3");
    expect(at(-4, 2)).toBe("10 9");
    expect(at(Number.NaN, 2)).toBe("10 9");
    expect(at(2, "all")).toBe("10 9 1 2 3");
    expect(at(1, 0)).toBe("10 9 1 2 3");
    expect(pageRows([], { page: 3, pageSize: 10 })).toEqual([]);
    expect([pageCountOf(0, 10), pageCountOf(21, 10), pageCountOf(21, "all")]).toEqual([1, 3, 1]);
  });
});

describe("facetCounts", () => {
  const filters = [...where("status", "is", ["paid"]), ...where("total", "more", 0)];

  it("leaves out the column's own filter, and keeps choices without a row", () => {
    expect([...facetCounts(orders, columns, { filters }, "status")]).toEqual([
      ["late", 0],
      ["open", 0],
      ["paid", 2],
    ]);
    expect(facetCounts(orders, columns, { search: "zoe" }, "status").get("late")).toBe(1);
  });

  it("goes by the options, then what no option names, then nothing", () => {
    const status: DataColumn<{ status: string | null }> = {
      id: "status",
      header: "Status",
      filter: {
        kind: "choice",
        options: [
          { value: "paid", label: "Paid" },
          { value: "draft", label: "Draft" },
        ],
      },
    };
    const rows = [{ status: null }, { status: "void" }, { status: "paid" }];
    expect([...facetCounts(rows, [status], {}, "status")]).toEqual([
      ["paid", 1],
      ["draft", 0],
      ["void", 1],
      ["", 1],
    ]);
    expect(facetCounts(rows, [status], {}, "gone").size).toBe(0);
  });
});

describe("columns", () => {
  it("names a column in plain text", () => {
    expect(columnLabel({ id: "total", header: "Total" })).toBe("Total");
    expect(columnLabel({ id: "total", header: "Total", label: "Amount" })).toBe("Amount");
    expect(columnLabel({ id: "total", header: createElement("b") })).toBe("total");
  });

  it("know what stands above them", () => {
    const groups = columnGroups([
      { id: "a", header: "A" },
      {
        id: "year",
        header: "2026",
        columns: [{ id: "q1", header: "Q1", columns: [{ id: "jan", header: "January" }] }],
      },
    ]);
    expect([...groups].map(([id, above]) => [id, ...above.map((each) => each.id)])).toEqual([
      ["a"],
      ["jan", "year", "q1"],
    ]);
  });

  it("stand in three parts, hidden ones too, and a new one beside the one it follows", () => {
    const ids = (order: string[], start: string[], end: string[]) =>
      Object.values(arrangeColumns(columns, { order, pinned: { start, end } })).map((part) =>
        part.map(({ id }) => id),
      );
    const all = leafColumns(columns).map(({ id }) => id);
    expect(ids([], [], [])).toEqual([[], all, []]);
    const [start, middle, end] = ids(["status", "id"], ["total", "nobody"], ["total", "id"]);
    expect(start).toEqual(["total"]);
    expect(end).toEqual(["id"]);
    expect(middle?.[0]).toBe("status");
    // It isn't in the order, and belongs behind "id", which stands last.
    expect(middle?.at(-1)).toBe("customer");
  });

  it("finds the columns with cells", () => {
    expect(leafColumns(columns).map(({ id }) => id)).toEqual([
      "id",
      "customer",
      "total",
      "status",
      "due",
    ]);
  });
});

it("keeps the state through JSON", () => {
  const state: DataTableState = {
    ...defaultTableState,
    sort: by("total", "descending"),
    filters: where("status", "is", ["paid"]),
    pageSize: "all",
    expanded: ["1042", "details:1042", "group:status=Paid"],
    widths: { total: 120 },
  };
  expect(JSON.parse(JSON.stringify(state))).toEqual(state);
});

it("lets a feature take a richer table than it asks for", () => {
  const feature: TableFeature<Order> = {
    id: "details",
    entries: (entries, table) =>
      entries.flatMap((entry) =>
        table.state.expanded.includes(`details:${entry.id}`)
          ? [entry, { key: `details:${entry.id}`, kind: "details", id: entry.id }]
          : [entry],
      ),
  };
  const table = {
    state: { ...defaultTableState, expanded: ["details:a"] },
    columns,
    visibleColumns: columns,
    matchingRows: orders,
    pageRows: orders,
    setPage: () => {},
  };
  const entries = feature.entries?.([{ key: "a", kind: "row", id: "a" }], table);
  expect(entries?.map(({ key }) => key)).toEqual(["a", "details:a"]);
});

describe("whose day a Date counts on", () => {
  /** Already the 25th in Auckland, and still the 24th in Rome. */
  const rows = [{ sent: new Date("2026-12-24T18:00:00Z") }];
  const sent = (kind: "date" | "choice") => [{ id: "sent", header: "Sent", filter: kind }];
  const zones = ["Pacific/Auckland", "Europe/Rome", "Pacific/Honolulu"];
  const zone = process.env.TZ;
  afterEach(() => {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  });

  it.each(zones)("is the zone's that it is given, also on a computer in %s", (machine) => {
    process.env.TZ = machine;
    const found = (search: string, timeZone: string) =>
      searchRows(rows, sent("date"), search, { timeZone }).length;
    expect([found("dec 25", zones[0] ?? ""), found("2026-12-25", zones[0] ?? "")]).toEqual([1, 1]);
    expect([found("dec 24", "Europe/Rome"), found("dec 25", "Europe/Rome")]).toEqual([1, 0]);
    const on = where("sent", "is", "2026-12-25");
    expect(filterRows(rows, sent("date"), on, { timeZone: "Pacific/Auckland" })).toHaveLength(1);
    expect(filterRows(rows, sent("date"), on, { timeZone: "Europe/Rome" })).toEqual([]);
    const choices = (timeZone: string) => [
      ...facetCounts(rows, sent("choice"), {}, "sent", { timeZone }).keys(),
    ];
    expect(zones.map(choices)).toEqual([["2026-12-25"], ["2026-12-24"], ["2026-12-24"]]);
  });

  it("is where the code runs without one", () => {
    process.env.TZ = "Pacific/Auckland";
    expect(searchRows(rows, sent("date"), "dec 25")).toHaveLength(1);
    expect(filterRows(rows, sent("date"), where("sent", "is", "2026-12-25"))).toHaveLength(1);
  });

  it("is a choice that finds its rows again", () => {
    const [day = ""] = facetCounts(rows, sent("choice"), {}, "sent").keys();
    expect(filterRows(rows, sent("choice"), where("sent", "is", [day]))).toEqual(rows);
    expect(filterRows(rows, sent("choice"), where("sent", "is", ["2020-01-01"]))).toEqual([]);
  });
});
