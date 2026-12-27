"use client";

import {
  type DataColumn,
  DataTableViews,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSortButton,
  type TableView,
  useDataTable,
  useSavedViews,
} from "glowyx-ui";

interface Invoice {
  id: string;
  customer: string;
  amount: number;
  status: "Paid" | "Late" | "Draft";
}

const invoices: Invoice[] = [
  { id: "2041", customer: "Harbour Books", amount: 320, status: "Paid" },
  { id: "2042", customer: "Mill Lane Bakery", amount: 1180, status: "Late" },
  { id: "2043", customer: "Fern and Fig", amount: 95, status: "Draft" },
  { id: "2044", customer: "Northside Cycles", amount: 2460, status: "Late" },
  { id: "2045", customer: "Studio Vale", amount: 740, status: "Paid" },
  { id: "2046", customer: "Oak Street Dental", amount: 510, status: "Late" },
];

const columns: DataColumn<Invoice>[] = [
  { id: "customer", header: "Customer", sortable: true },
  { id: "status", header: "Status", sortable: true, filter: "choice" },
  { id: "amount", header: "Amount", sortable: true, align: "end" },
];

// What everybody begins with. People's own views come after these.
const defaults: TableView[] = [
  { id: "all", name: "All", locked: true, count: 6, state: { filters: [], sort: [] } },
  {
    id: "late",
    name: "Late",
    count: 3,
    state: {
      filters: [{ id: "late", field: "status", operator: "is", value: ["Late"] }],
      sort: [],
    },
  },
  {
    id: "largest",
    name: "Largest first",
    state: { filters: [], sort: [{ column: "amount", direction: "descending" }] },
  },
];

const euros = new Intl.NumberFormat("en", { style: "currency", currency: "EUR" });

export default function DataTableViewsTabs() {
  const saved = useSavedViews({ storageKey: "example-invoice-views", defaults });
  const table = useDataTable({
    rows: invoices,
    columns,
    getRowId: (invoice) => invoice.id,
    defaultState: defaults[0]?.state,
  });
  const sort = table.state.sort[0];

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <DataTableViews table={table} {...saved} />
      <Table>
        <TableCaption className="sr-only">Invoices</TableCaption>
        <TableHeader>
          <TableRow>
            {table.visibleColumns.map(({ id, header, align }) => (
              <TableHead
                key={id}
                numeric={align === "end"}
                sort={sort?.column === id ? sort.direction : undefined}
              >
                <TableSortButton onClick={() => table.toggleSort(id)}>{header}</TableSortButton>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map(({ id, customer, status, amount }) => (
            <TableRow key={id}>
              <TableHead scope="row" className="font-normal text-foreground">
                {customer}
              </TableHead>
              <TableCell>{status}</TableCell>
              <TableCell numeric suppressHydrationWarning>
                {euros.format(amount)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
