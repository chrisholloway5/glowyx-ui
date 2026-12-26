"use client";

import {
  Badge,
  type DataColumn,
  DataTable,
  DataTableBulkBar,
  DataTableColumns,
  DataTableFilters,
  DataTablePagination,
  DataTableSearch,
  DataTableToolbar,
  SelectionBarAction,
  useDataTable,
} from "glowyx-ui";
import { ArchiveIcon, SendIcon } from "lucide-react";
import { useState } from "react";

interface Order {
  id: string;
  customer: string;
  state: string;
  channel: string;
  city: string;
  amount: number;
}

const customers = [
  "Harbour Timber",
  "Little Bakery",
  "Northside Cycles",
  "Atelier Rue",
  "Otter & Sons",
];
const states = ["Paid", "Open", "Refunded"];
const channels = ["Shop", "Phone", "Website"];
const cities = ["Bremen", "Porto", "Leeds", "Turin"];
const made: Order[] = Array.from({ length: 86 }, (_, i) => ({
  id: `${1086 - i}`,
  customer: customers[(i * 3) % customers.length] as string,
  state: states[(i * i) % 7 < 4 ? 0 : i % 3] as string,
  channel: channels[(i * 5) % 3] as string,
  city: cities[(i * 7) % 4] as string,
  amount: 20 + ((i * 137) % 900),
}));
const money = new Intl.NumberFormat("en", { style: "currency", currency: "EUR" });
const variants: Record<string, "success" | "secondary" | "outline"> = {
  Paid: "success",
  Open: "secondary",
  Refunded: "outline",
};

const columns: DataColumn<Order>[] = [
  { id: "id", header: "Order", rowHeader: true, sortable: true, hideable: false },
  { id: "customer", header: "Customer", sortable: true },
  {
    id: "state",
    header: "State",
    filter: "choice",
    cell: ({ state }) => <Badge variant={variants[state] ?? "outline"}>{state}</Badge>,
  },
  { id: "channel", header: "Channel", filter: "choice" },
  { id: "city", header: "City", sortable: true },
  {
    id: "amount",
    header: "Amount",
    align: "end",
    sortable: true,
    filter: "number",
    cell: ({ amount }) => <span suppressHydrationWarning>{money.format(amount)}</span>,
  },
];

export default function DataTableTogether() {
  const [orders, setOrders] = useState(made);
  const [height, setHeight] = useState<"sm" | "md" | "lg">("md");
  const table = useDataTable({
    rows: orders,
    columns,
    getRowId: (order) => order.id,
    selectionMode: "multiple",
    defaultState: { pageSize: 5, hidden: ["city"] },
  });
  return (
    <div className="flex w-full flex-col gap-3">
      <DataTableToolbar>
        <DataTableSearch table={table} label="Search orders" />
        <DataTableFilters table={table} className="flex-1" />
        <DataTableColumns table={table} density={{ value: height, onValueChange: setHeight }} />
      </DataTableToolbar>
      <DataTable table={table} label="Orders" size={height} surface="card" />
      <DataTableBulkBar table={table} clearAfter>
        {({ ids }) => (
          <>
            <SelectionBarAction icon={<SendIcon />} onClick={() => {}}>
              Remind
            </SelectionBarAction>
            <SelectionBarAction
              icon={<ArchiveIcon />}
              onClick={() => setOrders(orders.filter(({ id }) => !ids.includes(id)))}
            >
              Archive
            </SelectionBarAction>
          </>
        )}
      </DataTableBulkBar>
      <DataTablePagination table={table} label="Pages of orders" pageSizes={[5, 10, 25]} />
    </div>
  );
}
