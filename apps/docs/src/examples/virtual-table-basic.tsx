"use client";

import {
  Button,
  type DataColumn,
  DataTable,
  DataTableSearch,
  useDataTable,
  useVirtualTable,
  type VirtualTableHandle,
} from "glowyx-ui";
import { useRef } from "react";

interface Reading {
  id: string;
  place: string;
  minute: number;
  value: number;
}

const places = ["Boiler room", "Greenhouse", "Cellar", "Roof", "Cold store"];
const readings: Reading[] = Array.from({ length: 100_000 }, (_, i) => ({
  id: String(i + 1),
  place: places[(i * 3) % places.length] as string,
  minute: (i * 5) % 1440,
  value: ((i * 7919) % 400) / 10 - 5,
}));

const columns: DataColumn<Reading>[] = [
  { id: "id", header: "Reading", rowHeader: true, sortable: true, value: ({ id }) => Number(id) },
  { id: "place", header: "Place", sortable: true },
  {
    id: "minute",
    header: "Time",
    align: "end",
    cell: ({ minute }) =>
      [Math.floor(minute / 60), minute % 60].map((part) => String(part).padStart(2, "0")).join(":"),
  },
  {
    id: "value",
    header: "Temperature",
    align: "end",
    sortable: true,
    cell: ({ value }) => `${value.toFixed(1)} °C`,
  },
];

export default function VirtualTableBasic() {
  const handle = useRef<VirtualTableHandle>(null);
  const virtual = useVirtualTable<Reading>({ handleRef: handle });
  const table = useDataTable({
    rows: readings,
    columns,
    getRowId: (reading) => reading.id,
    selectionMode: "multiple",
    // Every row on one page: the list is long, and only what is in view is drawn.
    defaultState: { pageSize: "all" },
  });
  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <DataTableSearch table={table} label="Search readings" />
        <Button
          variant="outline"
          onClick={() => handle.current?.scrollToRow("50000", { align: "center" })}
        >
          Go to 50000
        </Button>
      </div>
      <DataTable
        table={table}
        label="Readings"
        features={[virtual]}
        stickyHeader
        maxHeight="24rem"
        surface="card"
        stripes
      />
    </div>
  );
}
