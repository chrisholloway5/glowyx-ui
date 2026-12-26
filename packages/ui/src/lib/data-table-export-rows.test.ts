import { describe, expect, it } from "vitest";
import type { DataTableModel } from "../hooks/use-data-table.js";
import { exportOffers, exportTable } from "./data-table-export-rows.js";
import { type DataColumn, defaultTableState, sortRows } from "./table-model.js";

interface Order {
  id: string;
  buyer: string;
  amount: number;
  paid?: Date;
}
const orders: Order[] = [
  { id: "1", buyer: "Mia", amount: 20.5, paid: new Date(2026, 2, 14) },
  { id: "2", buyer: "Ana", amount: 7 },
  { id: "3", buyer: "=SUM(A1)", amount: 100 },
];
const columns: DataColumn<Order>[] = [
  { id: "buyer", header: "Buyer", cell: ({ buyer }) => `${buyer}!` },
  { id: "note", header: "Note", value: () => null },
  { id: "amount", header: "", label: "Amount" },
  { id: "paid", header: "Paid" },
  { id: "actions", header: "Actions", cell: () => "Edit" },
];
const byId = (ids: string[]) => ids.flatMap((id) => columns.filter((column) => column.id === id));

/** A table as the hook gives it, as far as an export looks at it. */
function tableOf({
  selected = [],
  visible = ["amount", "buyer", "actions"],
  search = "",
  rows = orders,
  ...rest
}: Partial<Omit<DataTableModel<Order>, "rows">> & {
  selected?: string[];
  visible?: string[];
  search?: string;
  rows?: Order[];
} = {}): DataTableModel<Order> {
  const state = {
    ...defaultTableState,
    selected,
    search,
    sort: [{ column: "amount", direction: "descending" as const }],
  };
  const matchingRows = sortRows(rows, columns, state.sort).filter(({ buyer }) =>
    buyer.toLowerCase().includes(search),
  );
  return {
    mode: "client",
    rows,
    columns,
    visibleColumns: byId(visible),
    matchingRows,
    pageRows: matchingRows.slice(0, 1),
    rowCount: matchingRows.length,
    state,
    getRowId: ({ id }: Order) => id,
    isSelected: ({ id }: Order) => selected.includes(id),
    ...rest,
  } as DataTableModel<Order>;
}
const csv = (table: DataTableModel<Order>, options = {}) =>
  exportTable(table, { bom: false, ...options })
    .split("\r\n")
    .slice(0, -1);

describe("exportTable", () => {
  it("has the columns, the order and the values of the table, and no column of buttons", () => {
    expect(csv(tableOf())).toEqual(["Amount,Buyer", "100,'=SUM(A1)", "20.5,Mia", "7,Ana"]);
  });

  it("takes the hidden columns when asked, each at its place", () => {
    const all = csv(tableOf({ visible: ["amount", "buyer"] }), { columns: "all" });
    expect(all[0]).toBe("Amount,Paid,Buyer,Note");
    expect(all[2]).toBe("20.5,2026-03-14,Mia,");
  });

  it("takes the rows it is asked for, in the table's order", () => {
    const table = tableOf({ search: "a", selected: ["1", "3"] });
    expect(csv(table)).toHaveLength(4);
    expect(csv(tableOf({ search: "mia" }))).toEqual(["Amount,Buyer", "20.5,Mia"]);
    expect(csv(tableOf({ search: "mia" }), { scope: "all" })).toHaveLength(4);
    // Those that are chosen and hidden by the search too.
    expect(csv(tableOf({ search: "ana", selected: ["1", "3"] }), { scope: "selected" })).toEqual([
      "Amount,Buyer",
      "100,'=SUM(A1)",
      "20.5,Mia",
    ]);
    expect(csv(table, { scope: "page" })).toHaveLength(2);
    expect(csv(table, { rows: orders.slice(1, 2) })).toEqual(["Amount,Buyer", "7,Ana"]);
  });

  it("writes tabs for a spreadsheet, and objects for a program", () => {
    expect(exportTable(tableOf({ search: "mia" }), { format: "tsv" })).toBe(
      "Amount\tBuyer\r\n20.5\tMia\r\n",
    );
    expect(JSON.parse(exportTable(tableOf({ search: "mia" }), { format: "json" }))).toEqual([
      { amount: 20.5, buyer: "Mia" },
    ]);
    expect(csv(tableOf({ search: "mia" }), { separator: ";", decimal: "," })[1]).toBe('"20,5";Mia');
  });

  it("writes a header for no rows", () => {
    expect(csv(tableOf({ rows: [] }))).toEqual(["Amount,Buyer,Actions"]);
  });
});

describe("exportOffers", () => {
  const offers = (table: DataTableModel<Order>, canLoad = false) =>
    exportOffers(table, canLoad).map(({ scope, count, here }) => [scope, count, here]);

  it("asks only where there is a choice", () => {
    expect(offers(tableOf())).toEqual([["all", 3, true]]);
    expect(offers(tableOf({ search: "mia", selected: ["2"] }))).toEqual([
      ["selected", 1, true],
      ["matching", 1, true],
      ["all", 3, true],
    ]);
  });

  const server = (options = {}) =>
    tableOf({ mode: "server", rowCount: 340, matchingRows: orders, pageRows: orders, ...options });

  it("promises no rows that aren't there", () => {
    expect(offers(server())).toEqual([["page", 3, true]]);
    expect(offers(server({ rowCount: undefined }))).toEqual([["page", 3, true]]);
    // One of them is on another page.
    expect(offers(server({ selected: ["1", "77"] }))).toEqual([["page", 3, true]]);
    expect(offers(server({ selected: ["1"] }))).toEqual([
      ["selected", 1, true],
      ["page", 3, true],
    ]);
    // The page is all that matches, and not all there is.
    expect(offers(server({ search: "a", rowCount: 3 }))).toEqual([["matching", 3, true]]);
    expect(offers(server({ rowCount: 3 }))).toEqual([["all", 3, true]]);
  });

  it("offers them once they can be loaded, and doesn't guess their number", () => {
    expect(offers(server({ search: "a", selected: ["1", "77"] }), true)).toEqual([
      ["selected", 2, false],
      ["matching", 340, false],
      ["all", undefined, false],
    ]);
    const table = server({ search: "a" });
    const everything = { ...table, state: { ...table.state, allMatching: true } };
    expect(offers({ ...everything, isSelected: () => true }, true)[0]).toEqual([
      "selected",
      340,
      false,
    ]);
  });
});
