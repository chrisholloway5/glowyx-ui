"use client";

import { type DataColumn, DataTableCards, StatusCell, useDataTable } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type cards from "../content/items/data-table-cards.ts";

interface Room {
  id: string;
  name: string;
  floor: string;
  seats: number;
  state: string;
}

const rooms: Room[] = [
  { id: "1", name: "Attic", floor: "Second floor", seats: 6, state: "Free" },
  { id: "2", name: "Garden room", floor: "Ground floor", seats: 24, state: "Free" },
];
const columns: DataColumn<Room>[] = [
  { id: "name", header: "Room", rowHeader: true },
  { id: "floor", header: "Floor" },
  { id: "seats", header: "Seats" },
  {
    id: "state",
    header: "State",
    cell: ({ state }) => <StatusCell tone="success">{state}</StatusCell>,
  },
];

export default function DataTableCardsVariant({
  surface,
  size,
  columns: stand,
  state,
}: CombinationOf<typeof cards>) {
  const hasRows = state === "default" || state === "selected";
  const table = useDataTable({
    rows: hasRows ? rooms : [],
    columns,
    getRowId: ({ id }) => id,
    selectionMode: state === "selected" ? "multiple" : "none",
    defaultState: { selected: state === "selected" ? ["1"] : [] },
  });
  return (
    <DataTableCards
      table={table}
      label={`${surface}, ${size}, ${stand}, ${state}`}
      surface={surface}
      size={size}
      minCardWidth={stand === "stack" ? "100%" : "10rem"}
      loading={state === "loading"}
      loadingRows={2}
      columns={{ subtitle: "floor", meta: ["state"] }}
      className="w-104 max-w-full"
    />
  );
}
