"use client";

import {
  applyGridChanges,
  type DataColumn,
  DataGrid,
  type DataGridHandle,
  DataGridStatus,
  SelectionSums,
  useDataTable,
} from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

interface Trip {
  id: string;
  person: string;
  train: number | null;
  hotel: number | null;
  meals: number | null;
}

const trips: Trip[] = [
  { id: "1", person: "Mira Olsen", train: 84.5, hotel: 210, meals: 46.2 },
  { id: "2", person: "Tomas Reyes", train: 112, hotel: 185.5, meals: 38 },
  { id: "3", person: "Ada Lindqvist", train: null, hotel: 99, meals: 27.75 },
  { id: "4", person: "Kofi Mensah", train: 61.9, hotel: null, meals: 19.4 },
  { id: "5", person: "Yuki Tanabe", train: 240, hotel: 320, meals: 71.1 },
];

const columns: DataColumn<Trip>[] = [
  { id: "person", header: "Person", rowHeader: true },
  { id: "train", header: "Train", edit: "number", align: "end", width: 110 },
  { id: "hotel", header: "Hotel", edit: "number", align: "end", width: 110 },
  { id: "meals", header: "Meals", edit: "number", align: "end", width: 110 },
];

const getRowId = (trip: Trip) => trip.id;

export default function SelectionSumsBasic() {
  const [rows, setRows] = useState(trips);
  const table = useDataTable({ rows, columns, getRowId, defaultState: { pageSize: "all" } });
  const grid = useRef<DataGridHandle<Trip>>(null);
  // Only for this page: something is marked from the start.
  useEffect(() => {
    grid.current?.select({
      from: { id: "1", column: "train" },
      to: { id: "4", column: "hotel" },
    });
  }, []);
  return (
    <DataGrid
      table={table}
      label="Costs of the trips in euros"
      handleRef={grid}
      onCellsChange={(changes) => setRows((last) => applyGridChanges(last, changes, getRowId))}
      className="w-full"
    >
      <DataGridStatus>
        <SelectionSums />
      </DataGridStatus>
    </DataGrid>
  );
}
