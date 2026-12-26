"use client";

import { type DataColumn, DataTable, DataTableColumns, useDataTable } from "glowyx-ui";
import { useState } from "react";

interface Trip {
  id: string;
  from: string;
  to: string;
  driver: string;
  van: string;
  leaves: string;
  arrives: string;
  distance: number;
  parcels: number;
  fuel: number;
  tolls: number;
  weather: string;
}

const towns = ["Bremen", "Ghent", "Porto", "Turin", "Leeds"];
const trips: Trip[] = Array.from({ length: 5 }, (_, i) => ({
  id: `T-${204 + i}`,
  from: towns[i] as string,
  to: towns[(i + 2) % 5] as string,
  driver: ["Ines", "Tom", "Priya", "Jonas", "Mei"][i] as string,
  van: `Van ${(i % 3) + 1}`,
  leaves: `0${6 + (i % 3)}:15`,
  arrives: `1${3 + i}:40`,
  distance: 320 + i * 87,
  parcels: 41 + i * 13,
  fuel: 38 + i * 6,
  tolls: i * 4,
  weather: ["Dry", "Rain", "Fog"][i % 3] as string,
}));

const columns: DataColumn<Trip>[] = [
  { id: "id", header: "Trip", rowHeader: true, hideable: false, sortable: true },
  { id: "from", header: "From", sortable: true },
  { id: "to", header: "To", sortable: true },
  { id: "driver", header: "Driver" },
  { id: "van", header: "Van" },
  { id: "leaves", header: "Leaves" },
  { id: "arrives", header: "Arrives" },
  { id: "distance", header: "Distance", align: "end", cell: (trip) => `${trip.distance} km` },
  { id: "parcels", header: "Parcels", align: "end", sortable: true },
  { id: "fuel", header: "Fuel", align: "end", cell: (trip) => `${trip.fuel} l` },
  { id: "tolls", header: "Tolls", align: "end", cell: (trip) => `€${trip.tolls}` },
  { id: "weather", header: "Weather" },
];

export default function DataTableColumnsOrderAndPins() {
  const [height, setHeight] = useState<"sm" | "md" | "lg">("md");
  const table = useDataTable({
    rows: trips,
    columns,
    getRowId: (trip) => trip.id,
    defaultState: {
      hidden: ["fuel", "tolls", "weather"],
      pinned: { start: ["id"], end: [] },
      sort: [{ column: "parcels", direction: "descending" }],
    },
  });
  return (
    <div className="flex w-full flex-col items-end gap-3">
      <DataTableColumns table={table} density={{ value: height, onValueChange: setHeight }} />
      <DataTable table={table} label="Trips" size={height} surface="card" />
    </div>
  );
}
