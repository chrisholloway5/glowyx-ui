"use client";

import {
  Button,
  type DataColumn,
  Input,
  Label,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSortButton,
  useDataTable,
} from "glowyx-ui";

interface Room {
  id: string;
  name: string;
  floor: number;
  seats: number;
}

const rooms: Room[] = [
  { id: "r1", name: "Birch", floor: 1, seats: 6 },
  { id: "r2", name: "Alder", floor: 1, seats: 12 },
  { id: "r3", name: "Willow", floor: 2, seats: 4 },
  { id: "r4", name: "Hazel", floor: 2, seats: 8 },
  { id: "r5", name: "Rowan", floor: 2, seats: 20 },
  { id: "r6", name: "Maple", floor: 3, seats: 10 },
  { id: "r7", name: "Aspen", floor: 3, seats: 2 },
  { id: "r8", name: "Linden", floor: 4, seats: 40 },
  { id: "r9", name: "Elm", floor: 4, seats: 6 },
];

// Outside the component, so that they are the same ones in every render.
const columns: DataColumn<Room>[] = [
  { id: "name", header: "Room", sortable: true },
  { id: "floor", header: "Floor", sortable: true, align: "end" },
  { id: "seats", header: "Seats", sortable: true, align: "end" },
];

export default function UseDataTableClient() {
  const table = useDataTable({
    rows: rooms,
    columns,
    getRowId: (room) => room.id,
    defaultState: { pageSize: 4 },
  });
  const { page, sort, search } = table.state;
  const { pageCount = 1 } = table;

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div className="grid gap-2">
        <Label htmlFor="room-search">Search rooms</Label>
        <Input
          id="room-search"
          type="search"
          value={search}
          onChange={(event) => table.setSearch(event.target.value)}
        />
      </div>
      <Table>
        <TableCaption className="sr-only">Meeting rooms</TableCaption>
        <TableHeader>
          <TableRow>
            {table.visibleColumns.map(({ id, header, align }) => (
              <TableHead
                key={id}
                numeric={align === "end"}
                sort={sort[0]?.column === id ? sort[0].direction : undefined}
              >
                <TableSortButton onClick={() => table.toggleSort(id)}>{header}</TableSortButton>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map((room) => (
            <TableRow key={room.id}>
              <TableHead scope="row" className="font-normal text-foreground">
                {room.name}
              </TableHead>
              <TableCell numeric>{room.floor}</TableCell>
              <TableCell numeric>{room.seats}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          size="sm"
          variant="outline"
          disabled={page === 1}
          focusableWhenDisabled
          onClick={() => table.setPage(page - 1)}
        >
          Previous
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={page === pageCount}
          focusableWhenDisabled
          onClick={() => table.setPage(page + 1)}
        >
          Next
        </Button>
        <p role="status" className="text-muted-foreground text-sm">
          Page {page} of {pageCount}, {table.rowCount} rooms
        </p>
      </div>
    </div>
  );
}
