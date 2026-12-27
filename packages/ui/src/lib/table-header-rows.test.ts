import { describe, expect, it } from "vitest";
import { tableHeaderRows } from "./table-header-rows.js";
import { type DataColumn, leafColumns } from "./table-model.js";

type Row = Record<string, unknown>;
const name: DataColumn<Row> = { id: "name", header: "Name" };
const north: DataColumn<Row> = { id: "north", header: "North" };
const south: DataColumn<Row> = { id: "south", header: "South" };
const total: DataColumn<Row> = { id: "total", header: "Total" };
const sales: DataColumn<Row> = { id: "sales", header: "Sales", columns: [north, south] };
const columns: DataColumn<Row>[] = [name, sales, total];

const drawn = (rows: ReturnType<typeof tableHeaderRows<Row>>) =>
  rows.map((cells) =>
    cells.map(({ column, colSpan, rowSpan }) => `${column.id} ${colSpan}x${rowSpan}`),
  );

describe("tableHeaderRows", () => {
  it("is one row while no columns share a header", () => {
    const rows = tableHeaderRows([name, total], [name, total]);
    expect(drawn(rows)).toEqual([["name 1x1", "total 1x1"]]);
    expect(rows[0]?.[0]).toMatchObject({ isGroup: false, at: 0, pin: undefined });
  });

  it("puts a shared header over its columns, and lets the others reach down", () => {
    const rows = tableHeaderRows(columns, leafColumns(columns));
    expect(drawn(rows)).toEqual([
      ["name 1x2", "sales 2x1", "total 1x2"],
      ["north 1x1", "south 1x1"],
    ]);
    expect(rows[0]?.[1]).toMatchObject({ isGroup: true, at: 1 });
    expect(rows[1]?.[1]).toMatchObject({ isGroup: false, at: 2 });
  });

  it("goes as deep as the headers do", () => {
    const deep: DataColumn<Row>[] = [{ id: "year", header: "Year", columns: [sales, total] }, name];
    expect(drawn(tableHeaderRows(deep, leafColumns(deep)))).toEqual([
      ["year 3x1", "name 1x3"],
      ["sales 2x1", "total 1x2"],
      ["north 1x1", "south 1x1"],
    ]);
  });

  it("repeats a shared header whose columns stand apart", () => {
    expect(drawn(tableHeaderRows(columns, [north, name, south]))).toEqual([
      ["sales 1x1", "name 1x2", "sales 1x1"],
      ["north 1x1", "south 1x1"],
    ]);
  });

  it("parts a shared header where some of its columns are pinned", () => {
    const rows = tableHeaderRows(columns, [north, south, name, total], {
      start: ["north"],
      end: ["total"],
    });
    expect(rows[0]?.map(({ column, colSpan, pin }) => [column.id, colSpan, pin])).toEqual([
      ["sales", 1, "start"],
      ["sales", 1, undefined],
      ["name", 1, undefined],
      ["total", 1, "end"],
    ]);
  });

  it("takes a shared header away with the last of its columns", () => {
    expect(drawn(tableHeaderRows(columns, [name, total]))).toEqual([["name 1x1", "total 1x1"]]);
  });

  it("draws a column that isn't among the given ones, and has a row when there is none", () => {
    const added = { id: "added", header: "Added" };
    expect(drawn(tableHeaderRows(columns, [added, south]))).toEqual([
      ["added 1x2", "sales 1x1"],
      ["south 1x1"],
    ]);
    expect(tableHeaderRows(columns, [])).toEqual([[]]);
  });
});
