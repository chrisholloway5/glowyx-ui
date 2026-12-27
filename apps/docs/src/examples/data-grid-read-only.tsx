"use client";

import { type DataColumn, DataGrid, useDataTable } from "glowyx-ui";

interface Crossing {
  id: string;
  ship: string;
  leaves: string;
  arrives: string;
  cars: number;
  passengers: number;
}

const crossings: Crossing[] = [
  { id: "1", ship: "Marlin", leaves: "06:10", arrives: "07:35", cars: 38, passengers: 121 },
  { id: "2", ship: "Heron", leaves: "07:40", arrives: "09:05", cars: 44, passengers: 203 },
  { id: "3", ship: "Marlin", leaves: "09:20", arrives: "10:45", cars: 51, passengers: 188 },
  { id: "4", ship: "Heron", leaves: "11:00", arrives: "12:25", cars: 29, passengers: 97 },
  { id: "5", ship: "Marlin", leaves: "13:15", arrives: "14:40", cars: 33, passengers: 140 },
  { id: "6", ship: "Heron", leaves: "16:30", arrives: "17:55", cars: 57, passengers: 264 },
];

const columns: DataColumn<Crossing>[] = [
  { id: "leaves", header: "Leaves", rowHeader: true, width: 100 },
  { id: "arrives", header: "Arrives", width: 100 },
  { id: "ship", header: "Ship" },
  { id: "cars", header: "Cars", align: "end", sortable: true, width: 110 },
  { id: "passengers", header: "Passengers", align: "end", sortable: true, width: 150 },
];

export default function DataGridReadOnly() {
  const table = useDataTable({
    rows: crossings,
    columns,
    getRowId: (crossing) => crossing.id,
    defaultState: { pageSize: "all" },
  });
  // Without onCellsChange nothing can be changed. A press marks a whole row here.
  return (
    <DataGrid
      table={table}
      label="Crossings on Friday"
      selection="rows"
      lines="rows"
      className="w-full"
    />
  );
}
