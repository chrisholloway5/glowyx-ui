"use client";

import {
  Checkbox,
  type DataColumn,
  DataTableExport,
  DataTableSearch,
  DataTableToolbar,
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
  buyer: string;
  placed: string;
  total: number;
}

const orders: Order[] = [
  { id: "1042", buyer: "Ana Silva", placed: "2026-03-14", total: 129.5 },
  { id: "1041", buyer: "Ben Okoro", placed: "2026-03-13", total: 48 },
  { id: "1040", buyer: "Mia Lund", placed: "2026-03-13", total: 312.9 },
  { id: "1039", buyer: "Li Wei", placed: "2026-03-11", total: 75.25 },
  { id: "1038", buyer: "Tomás Rey", placed: "2026-03-10", total: 19.99 },
];

const euros = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
const columns: DataColumn<Order>[] = [
  { id: "id", header: "Order" },
  { id: "buyer", header: "Buyer" },
  { id: "placed", header: "Placed" },
  // On paper as here, and in the file a plain number that can be added up.
  {
    id: "total",
    header: "Total",
    align: "end",
    cell: ({ total }) => <span suppressHydrationWarning>{euros.format(total)}</span>,
  },
];

export default function DataTableExportBasic() {
  const table = useDataTable({
    rows: orders,
    columns,
    getRowId: (order) => order.id,
    selectionMode: "multiple",
  });
  return (
    <div className="flex w-full flex-col gap-3">
      <DataTableToolbar>
        <DataTableSearch table={table} label="Search orders" />
        <DataTableExport table={table} fileName="orders" className="ms-auto" />
      </DataTableToolbar>
      <Table aria-label="Orders">
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <Checkbox
                aria-label="Select all orders"
                checked={table.pageSelection === "all"}
                indeterminate={table.pageSelection === "some"}
                onCheckedChange={() => table.togglePage()}
              />
            </TableHead>
            {columns.map(({ id, header, align }) => (
              <TableHead key={id} numeric={align === "end"}>
                {header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map((order) => (
            <TableRow key={order.id}>
              <TableCell>
                <Checkbox
                  aria-label={`Select order ${order.id}`}
                  checked={table.isSelected(order)}
                  onCheckedChange={() => table.toggleRow(order.id)}
                />
              </TableCell>
              <TableCell>{order.id}</TableCell>
              <TableCell>{order.buyer}</TableCell>
              <TableCell>{order.placed}</TableCell>
              <TableCell numeric suppressHydrationWarning>
                {euros.format(order.total)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
