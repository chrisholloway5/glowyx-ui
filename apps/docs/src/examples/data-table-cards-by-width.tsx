"use client";

import {
  ActionsCell,
  type DataColumn,
  DataTable,
  DataTableCards,
  DataTableLayout,
  DateCell,
  MenuItem,
  NumberCell,
  StatusCell,
  type StatusProps,
  useDataTable,
} from "glowyx-ui";

interface Order {
  number: string;
  customer: string;
  state: "Paid" | "Open" | "Refunded";
  total: number;
  day: string;
  note?: string;
}

const orders: Order[] = [
  { number: "INV-1042", customer: "Miller Bikes", state: "Paid", total: 86.5, day: "2026-12-21" },
  {
    number: "INV-1041",
    customer: "Harbour Baths",
    state: "Open",
    total: 1240,
    day: "2026-12-19",
    note: "Pays by bank transfer",
  },
  {
    number: "INV-1040",
    customer: "Northlight Radio",
    state: "Refunded",
    total: 312.75,
    day: "2026-12-18",
  },
  { number: "INV-1039", customer: "Café Aurora", state: "Paid", total: 58, day: "2026-12-16" },
];
const tones: Record<Order["state"], StatusProps["tone"]> = {
  Paid: "success",
  Open: "warning",
  Refunded: "default",
};

const columns: DataColumn<Order>[] = [
  { id: "customer", header: "Customer", rowHeader: true, sortable: true },
  { id: "number", header: "Number" },
  {
    id: "state",
    header: "State",
    cell: ({ state }) => <StatusCell tone={tones[state]}>{state}</StatusCell>,
  },
  {
    id: "total",
    header: "Total",
    align: "end",
    sortable: true,
    sortLabels: { ascending: "Lowest first", descending: "Highest first" },
    cell: ({ total }) => (
      <NumberCell value={total} format={{ style: "currency", currency: "EUR" }} />
    ),
  },
  {
    id: "day",
    header: "Day",
    sortable: true,
    sortLabels: { ascending: "Oldest first", descending: "Newest first" },
    cell: ({ day }) => <DateCell value={day} />,
  },
  { id: "note", header: "Note" },
];

const actions = ({ number }: Order) => (
  <ActionsCell label={number}>
    <MenuItem>Send again</MenuItem>
    <MenuItem>Refund</MenuItem>
  </ActionsCell>
);

export default function DataTableCardsByWidthExample() {
  const table = useDataTable({
    rows: orders,
    columns,
    getRowId: ({ number }) => number,
    selectionMode: "multiple",
  });

  return (
    // Drag the corner: below 40rem the table becomes cards.
    <div className="max-w-full resize-x overflow-auto p-1">
      <DataTableLayout
        table={<DataTable table={table} label="Orders" rowActions={actions} />}
        cards={
          <DataTableCards
            table={table}
            label="Orders"
            columns={{ title: "customer", subtitle: "number", meta: ["state"] }}
            rowActions={actions}
          />
        }
      />
    </div>
  );
}
