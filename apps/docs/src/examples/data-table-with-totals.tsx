"use client";

import { Button, type DataColumn, DataTable, DataTableSearch, useDataTable } from "glowyx-ui";
import { useState } from "react";

interface Line {
  id: string;
  item: string;
  count: number;
  price: number;
}

const lines: Line[] = [
  { id: "1", item: "Oak shelf, 80 cm", count: 4, price: 32 },
  { id: "2", item: "Oak shelf, 120 cm", count: 2, price: 44 },
  { id: "3", item: "Wall bracket", count: 12, price: 3.5 },
  { id: "4", item: "Screws, box of 100", count: 1, price: 6.9 },
  { id: "5", item: "Beeswax", count: 1, price: 11.2 },
];
const euros = new Intl.NumberFormat("en", { style: "currency", currency: "EUR" });

const columns: DataColumn<Line>[] = [
  { id: "item", header: "Item", rowHeader: true, footer: "Together" },
  {
    id: "count",
    header: "Count",
    align: "end",
    // Of the rows that match, on every page.
    footer: (rows) => rows.reduce((sum, { count }) => sum + count, 0),
  },
  {
    id: "price",
    header: "Price",
    align: "end",
    cell: ({ price }) => <span suppressHydrationWarning>{euros.format(price)}</span>,
  },
  {
    id: "sum",
    header: "Sum",
    align: "end",
    value: ({ count, price }) => count * price,
    cell: ({ count, price }) => <span suppressHydrationWarning>{euros.format(count * price)}</span>,
    footer: (rows) => (
      <span suppressHydrationWarning>
        {euros.format(rows.reduce((sum, { count, price }) => sum + count * price, 0))}
      </span>
    ),
  },
];

export default function DataTableWithTotals() {
  const [rows, setRows] = useState(lines);
  const table = useDataTable({ rows, columns, getRowId: (line) => line.id });
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <DataTableSearch table={table} label="Search items" />
        <Button
          variant="outline"
          onClick={() =>
            setRows(
              rows.map((line) => (line.id === "3" ? { ...line, count: line.count + 1 } : line)),
            )
          }
        >
          One more bracket
        </Button>
      </div>
      <DataTable table={table} label="Items of the order" stripes surface="card" />
    </div>
  );
}
