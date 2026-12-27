"use client";

import { Badge, type DataColumn, DataTable, useDataTable } from "glowyx-ui";

interface Invoice {
  id: string;
  customer: string;
  state: "Paid" | "Open" | "Late";
  due: string;
  amount: number;
}

const invoices: Invoice[] = [
  { id: "INV-1050", customer: "Harbour Timber", state: "Open", due: "2026-04-02", amount: 1240 },
  { id: "INV-1049", customer: "Little Bakery", state: "Paid", due: "2026-03-28", amount: 86.5 },
  { id: "INV-1048", customer: "Northside Cycles", state: "Late", due: "2026-03-01", amount: 415 },
  { id: "INV-1047", customer: "Atelier Rue", state: "Paid", due: "2026-03-19", amount: 2380 },
  { id: "INV-1046", customer: "Sunday Records", state: "Open", due: "2026-04-11", amount: 149 },
  { id: "INV-1045", customer: "Palm Street Clinic", state: "Paid", due: "2026-03-14", amount: 930 },
  { id: "INV-1044", customer: "Otter & Sons", state: "Paid", due: "2026-03-10", amount: 57.2 },
  { id: "INV-1043", customer: "Field Kitchen", state: "Late", due: "2026-02-22", amount: 688 },
  { id: "INV-1042", customer: "Harbour Timber", state: "Paid", due: "2026-03-02", amount: 1240 },
  { id: "INV-1041", customer: "Glasshouse Studio", state: "Paid", due: "2026-02-27", amount: 312 },
];
const money = new Intl.NumberFormat("en", { style: "currency", currency: "EUR" });
const days = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });
const variants = { Paid: "success", Open: "secondary", Late: "error" } as const;

const columns: DataColumn<Invoice>[] = [
  { id: "id", header: "Invoice", rowHeader: true, sortable: true },
  { id: "customer", header: "Customer", sortable: true },
  {
    id: "state",
    header: "State",
    sortable: true,
    cell: ({ state }) => <Badge variant={variants[state]}>{state}</Badge>,
  },
  {
    id: "due",
    header: "Due",
    sortable: true,
    cell: ({ due }) => <span suppressHydrationWarning>{days.format(new Date(due))}</span>,
  },
  {
    id: "amount",
    header: "Amount",
    align: "end",
    sortable: true,
    cell: ({ amount }) => <span suppressHydrationWarning>{money.format(amount)}</span>,
  },
];

export default function DataTableBasic() {
  const table = useDataTable({ rows: invoices, columns, getRowId: (invoice) => invoice.id });
  return <DataTable table={table} label="Invoices" />;
}
