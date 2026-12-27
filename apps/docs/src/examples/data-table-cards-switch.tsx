"use client";

import {
  type DataColumn,
  DataTable,
  DataTableCards,
  DataTableLayout,
  DataTablePagination,
  SearchField,
  useDataTable,
} from "glowyx-ui";

interface Room {
  id: string;
  name: string;
  floor: string;
  seats: number;
  screen: boolean;
}

const names = ["Attic", "Garden", "Harbour", "Library", "Workshop", "Studio", "Cellar", "Terrace"];
const floors = ["Ground floor", "First floor", "Second floor"];
const rooms: Room[] = Array.from({ length: 24 }, (_, i) => ({
  id: `room-${i + 1}`,
  name: `${names[i % names.length]} ${Math.floor(i / names.length) + 1}`,
  floor: floors[i % floors.length] ?? "",
  seats: 4 + ((i * 7) % 20),
  screen: i % 3 !== 0,
}));

const columns: DataColumn<Room>[] = [
  { id: "name", header: "Room", rowHeader: true, sortable: true },
  { id: "floor", header: "Floor", sortable: true },
  { id: "seats", header: "Seats", align: "end", sortable: true },
  { id: "screen", header: "Screen" },
];

export default function DataTableCardsSwitchExample() {
  const table = useDataTable({
    rows: rooms,
    columns,
    getRowId: ({ id }) => id,
    selectionMode: "multiple",
    defaultState: { pageSize: 6 },
  });

  return (
    <div className="grid gap-4">
      <DataTableLayout
        showSwitch
        defaultView="cards"
        table={<DataTable table={table} label="Rooms" />}
        cards={
          <DataTableCards
            table={table}
            label="Rooms"
            surface="outline"
            minCardWidth="13rem"
            columns={{ title: "name", subtitle: "floor", main: ["seats", "screen"] }}
          />
        }
      >
        <SearchField
          size="sm"
          className="max-w-60"
          aria-label="Search rooms"
          placeholder="Search rooms"
          value={table.state.search}
          onValueChange={table.setSearch}
        />
      </DataTableLayout>
      <DataTablePagination table={table} />
    </div>
  );
}
