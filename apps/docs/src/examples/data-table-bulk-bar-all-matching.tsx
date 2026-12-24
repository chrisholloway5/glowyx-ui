"use client";

import {
  Checkbox,
  type DataColumn,
  DataTableBulkBar,
  type DataTableBulkSelection,
  SelectionBarAction,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useDataTable,
} from "glowyx-ui";
import { useState } from "react";

interface Invoice {
  id: string;
  customer: string;
  days: number;
}

/** The page that the server has sent. It found 340 late invoices. */
const page: Invoice[] = [
  { id: "2047", customer: "Harbour Office", days: 41 },
  { id: "2046", customer: "North Clinic", days: 38 },
  { id: "2045", customer: "Mill Bakery", days: 36 },
  { id: "2044", customer: "Old Station", days: 33 },
];
const columns: DataColumn<Invoice>[] = [
  { id: "id", header: "Invoice" },
  { id: "customer", header: "Customer" },
  { id: "days", header: "Days late", align: "end", filter: "number" },
];

export default function DataTableBulkBarAllMatching() {
  const [sent, setSent] = useState("");
  const table = useDataTable({
    rows: page,
    columns,
    getRowId: (invoice) => invoice.id,
    mode: "server",
    rowCount: 340,
    selectionMode: "multiple",
    defaultState: {
      pageSize: 4,
      filters: [{ id: "late", field: "days", operator: "at-least", value: 30 }],
      selected: page.map(({ id }) => id),
    },
  });

  /** Stands in for a request. For all that match the server gets the filter, and no list of ids. */
  async function remind({ ids, allMatching, filters }: DataTableBulkSelection) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    setSent(JSON.stringify(allMatching ? { filters } : { ids }));
  }

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <DataTableBulkBar table={table} variant="header" clearAfter>
        {(selection: DataTableBulkSelection) => (
          <SelectionBarAction onClick={() => remind(selection)}>Send a reminder</SelectionBarAction>
        )}
      </DataTableBulkBar>
      <Table aria-label="Late invoices">
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <Checkbox
                aria-label="Select this page"
                checked={table.pageSelection === "all"}
                indeterminate={table.pageSelection === "some"}
                onCheckedChange={(checked) => table.togglePage(checked)}
              />
            </TableHead>
            <TableHead>Invoice</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead numeric>Days late</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map((invoice) => (
            <TableRow key={invoice.id} data-selected={table.isSelected(invoice)}>
              <TableCell>
                <Checkbox
                  aria-label={`Select invoice ${invoice.id}`}
                  checked={table.isSelected(invoice)}
                  onCheckedChange={(checked) => table.toggleRow(invoice.id, checked)}
                />
              </TableCell>
              <TableCell className="tabular-nums">{invoice.id}</TableCell>
              <TableCell>{invoice.customer}</TableCell>
              <TableCell numeric>{invoice.days}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p role="status" className="wrap-anywhere min-h-5 text-muted-foreground text-sm">
        {sent && `The server got ${sent}`}
      </p>
    </div>
  );
}
