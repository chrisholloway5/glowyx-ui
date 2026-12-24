"use client";

import {
  ActiveFilters,
  type DataColumn,
  DataTableFilters,
  Status,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useDataTable,
} from "glowyx-ui";

interface Order {
  id: string;
  customer: string;
  status: "paid" | "open" | "late";
  total: number;
  day: string;
}

const customers = ["Ines Moreau", "Tom Avery", "Priya Nair", "Jonas Lind", "Mei Tanaka"];
const statuses = ["paid", "open", "paid", "late"] as const;
const orders: Order[] = Array.from({ length: 48 }, (_, index) => ({
  id: String(5348 - index),
  customer: customers[(index * 3) % customers.length] as string,
  status: statuses[index % statuses.length] as Order["status"],
  total: 18 + ((index * 37) % 240),
  day: `2026-0${6 - Math.floor(index / 10)}-${String(28 - (index % 10) * 2).padStart(2, "0")}`,
}));
const names = { paid: "Paid", open: "Open", late: "Late" };
const tones = { paid: "success", open: "info", late: "error" } as const;

const columns: DataColumn<Order>[] = [
  { id: "id", header: "Order" },
  { id: "customer", header: "Customer", filter: "choice" },
  {
    id: "status",
    header: "Status",
    filter: {
      kind: "choice",
      options: Object.entries(names).map(([value, label]) => ({ value, label })),
    },
  },
  { id: "day", header: "Day", filter: "date" },
  { id: "total", header: "Total", align: "end", filter: "number" },
];

export default function DataTableFiltersButtons() {
  const table = useDataTable({
    rows: orders,
    columns,
    getRowId: (order) => order.id,
    defaultState: {
      pageSize: 6,
      filters: [{ id: "status", field: "status", operator: "is", value: ["open", "late"] }],
    },
  });

  return (
    <div className="flex w-full flex-col gap-3">
      <DataTableFilters table={table} columns={["status", "customer", "total", "day"]} size="sm" />
      <ActiveFilters table={table} />
      <Table aria-label="Orders">
        <TableHeader>
          <TableRow>
            <TableHead>Order</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Day</TableHead>
            <TableHead numeric>Total</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map(({ id, customer, status, day, total }) => (
            <TableRow key={id}>
              <TableCell className="tabular-nums">{id}</TableCell>
              <TableCell>{customer}</TableCell>
              <TableCell>
                <Status tone={tones[status]}>{names[status]}</Status>
              </TableCell>
              <TableCell className="tabular-nums">{day}</TableCell>
              <TableCell numeric>£{total}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {table.rowCount === 0 && (
        <p className="text-center text-muted-foreground text-sm">No order matches these filters.</p>
      )}
    </div>
  );
}
