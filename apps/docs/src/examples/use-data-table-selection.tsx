"use client";

import {
  Button,
  Checkbox,
  type DataColumn,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useDataTable,
} from "glowyx-ui";

interface Invoice {
  id: string;
  customer: string;
  state: "open" | "sent";
}

const invoices: Invoice[] = [
  { id: "2041", customer: "Harbour Café", state: "open" },
  { id: "2042", customer: "North School", state: "open" },
  { id: "2043", customer: "Garden Centre", state: "sent" },
  { id: "2044", customer: "Old Station", state: "open" },
  { id: "2045", customer: "Mill Bakery", state: "open" },
  { id: "2046", customer: "North Clinic", state: "sent" },
  { id: "2047", customer: "Harbour Office", state: "open" },
];
const columns: DataColumn<Invoice>[] = [
  { id: "id", header: "Invoice" },
  { id: "customer", header: "Customer" },
];

export default function UseDataTableSelection() {
  const table = useDataTable({
    rows: invoices,
    columns,
    getRowId: (invoice) => invoice.id,
    selectionMode: "multiple",
    // What has been sent can't be sent again.
    isRowSelectable: (invoice) => invoice.state === "open",
    defaultState: { pageSize: 4, selected: ["2042"] },
  });
  const { page, selected } = table.state;

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="flex min-h-8 flex-wrap items-center gap-3">
        <p role="status" className="text-sm">
          {selected.length} selected
        </p>
        <Button size="sm" variant="outline" onClick={() => table.selectAllMatching()}>
          Select all open ones
        </Button>
        <Button size="sm" variant="ghost" onClick={table.clearSelection}>
          Clear
        </Button>
      </div>
      <Table>
        <TableCaption className="sr-only">Invoices to send</TableCaption>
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
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map((invoice) => (
            <TableRow key={invoice.id} data-selected={table.isSelected(invoice)}>
              <TableCell>
                <Checkbox
                  aria-label={`Select invoice ${invoice.id}`}
                  checked={table.isSelected(invoice)}
                  disabled={!table.isRowSelectable(invoice)}
                  onCheckedChange={(checked) => table.toggleRow(invoice.id, checked)}
                />
              </TableCell>
              <TableHead scope="row" className="font-normal text-foreground">
                {invoice.id}
              </TableHead>
              <TableCell>
                {invoice.customer}
                {invoice.state === "sent" && " (sent)"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Button
        size="sm"
        variant="outline"
        className="self-start"
        onClick={() => table.setPage(page === 1 ? 2 : 1)}
      >
        {page === 1 ? "Next page" : "Previous page"}
      </Button>
    </div>
  );
}
