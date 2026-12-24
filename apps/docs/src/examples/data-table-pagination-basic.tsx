"use client";

import {
  Checkbox,
  type DataColumn,
  DataTablePagination,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useDataTable,
} from "glowyx-ui";

interface Booking {
  id: string;
  guest: string;
  nights: number;
}

const guests = ["Ines Moreau", "Tom Avery", "Priya Nair", "Jonas Lind", "Mei Tanaka", "Omar Said"];
const bookings: Booking[] = Array.from({ length: 86 }, (_, index) => ({
  id: `B-${1086 - index}`,
  guest: guests[(index * 5) % guests.length] as string,
  nights: 1 + ((index * 3) % 7),
}));
const columns: DataColumn<Booking>[] = [
  { id: "id", header: "Booking" },
  { id: "guest", header: "Guest" },
  { id: "nights", header: "Nights", align: "end" },
];

export default function DataTablePaginationBasic() {
  const table = useDataTable({
    rows: bookings,
    columns,
    getRowId: (booking) => booking.id,
    selectionMode: "multiple",
    defaultState: { pageSize: 5, page: 2, selected: ["B-1080", "B-1079", "B-1060"] },
  });

  return (
    <div className="flex w-full flex-col gap-4">
      <Table aria-label="Bookings">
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
            <TableHead>Booking</TableHead>
            <TableHead>Guest</TableHead>
            <TableHead numeric>Nights</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map((booking) => (
            <TableRow key={booking.id} data-selected={table.isSelected(booking)}>
              <TableCell>
                <Checkbox
                  aria-label={`Select ${booking.id}`}
                  checked={table.isSelected(booking)}
                  onCheckedChange={(checked) => table.toggleRow(booking.id, checked)}
                />
              </TableCell>
              <TableCell className="tabular-nums">{booking.id}</TableCell>
              <TableCell>{booking.guest}</TableCell>
              <TableCell numeric>{booking.nights}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <DataTablePagination table={table} label="Pages of bookings" pageSizes={[5, 10, 25, "all"]} />
    </div>
  );
}
