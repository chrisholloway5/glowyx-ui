"use client";

import { type DataColumn, DataTable, SelectionSums, useDataTable } from "glowyx-ui";

interface Invoice {
  id: string;
  customer: string;
  amount: number;
}

const invoices: Invoice[] = [
  { id: "1050", customer: "Harbour Timber", amount: 1240 },
  { id: "1049", customer: "Little Bakery", amount: 86.5 },
  { id: "1048", customer: "Northside Cycles", amount: 415 },
  { id: "1047", customer: "Atelier Rue", amount: 2380 },
  { id: "1046", customer: "Sunday Records", amount: 149 },
];

const money = new Intl.NumberFormat("en", { style: "currency", currency: "EUR" });

const columns: DataColumn<Invoice>[] = [
  { id: "id", header: "Invoice", rowHeader: true },
  { id: "customer", header: "Customer" },
  {
    id: "amount",
    header: "Amount",
    align: "end",
    cell: ({ amount }) => <span suppressHydrationWarning>{money.format(amount)}</span>,
  },
];

export default function SelectionSumsPlainTable() {
  const table = useDataTable({
    rows: invoices,
    columns,
    getRowId: (invoice) => invoice.id,
    selectionMode: "multiple",
    defaultState: { selected: ["1050", "1048", "1046"] },
  });
  const { selected } = table.state;
  return (
    <div className="flex w-full flex-col gap-2">
      <DataTable table={table} label="Invoices" />
      <SelectionSums
        values={invoices.filter(({ id }) => selected.includes(id)).map(({ amount }) => amount)}
        format={(value, kind) => (kind === "count" ? String(value) : money.format(value))}
        minimum={1}
        labels={{ group: (count) => `Of the ${count} ticked invoices` }}
        className="px-2"
      />
    </div>
  );
}
