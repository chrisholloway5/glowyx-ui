"use client";

import {
  ActiveFilters,
  ColumnFilterButton,
  type DataColumn,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useDataTable,
} from "glowyx-ui";

interface Loan {
  id: string;
  title: string;
  reader: string;
  days: number;
}

const loans: Loan[] = [
  { id: "1", title: "Birds of the coast", reader: "Omar Said", days: 3 },
  { id: "2", title: "Bread at home", reader: "Mei Tanaka", days: 18 },
  { id: "3", title: "The night train", reader: "Ines Moreau", days: 25 },
  { id: "4", title: "Knots and ropes", reader: "Omar Said", days: 9 },
  { id: "5", title: "A short history of maps", reader: "Tom Avery", days: 31 },
];
const columns: DataColumn<Loan>[] = [
  { id: "title", header: "Book", filter: "text" },
  { id: "reader", header: "Reader", filter: "choice" },
  { id: "days", header: "Days", align: "end", filter: "number" },
];

export default function DataTableFiltersInTheHeader() {
  const table = useDataTable({
    rows: loans,
    columns,
    getRowId: (loan) => loan.id,
    defaultState: {
      filters: [{ id: "days", field: "days", operator: "at-least", value: 7 }],
    },
  });

  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <ActiveFilters table={table} />
      <Table aria-label="Books on loan">
        <TableHeader>
          <TableRow>
            {table.visibleColumns.map(({ id, header, align }) => (
              <TableHead key={id} numeric={align === "end"}>
                <span className="inline-flex items-center gap-1">
                  {header}
                  <ColumnFilterButton table={table} column={id} iconOnly size="sm" />
                </span>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map(({ id, title, reader, days }) => (
            <TableRow key={id}>
              <TableCell>{title}</TableCell>
              <TableCell>{reader}</TableCell>
              <TableCell numeric>{days}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
