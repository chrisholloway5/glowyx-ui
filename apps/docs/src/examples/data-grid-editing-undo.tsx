"use client";

import {
  applyGridChanges,
  Button,
  type DataColumn,
  DataGrid,
  useDataTable,
  useGridHistory,
} from "glowyx-ui";
import { Redo2Icon, Undo2Icon } from "lucide-react";
import { useState } from "react";

interface Plant {
  id: string;
  name: string;
  water: number | null;
  place: string;
}

const plants: Plant[] = [
  { id: "1", name: "Rosemary", water: 7, place: "Kitchen window" },
  { id: "2", name: "Fern", water: 3, place: "Bathroom" },
  { id: "3", name: "Aloe", water: 14, place: "Desk" },
  { id: "4", name: "Ivy", water: 5, place: "Stairs" },
];

const columns: DataColumn<Plant>[] = [
  { id: "name", header: "Plant", rowHeader: true, edit: "text", sortable: true, width: 160 },
  { id: "water", header: "Days between watering", edit: "number", align: "end", width: 190 },
  { id: "place", header: "Where it stands", edit: "text" },
];

const getRowId = (plant: Plant) => plant.id;

export default function DataGridEditingUndo() {
  const [rows, setRows] = useState(plants);
  const table = useDataTable({ rows, columns, getRowId, defaultState: { pageSize: "all" } });
  const history = useGridHistory<Plant>();
  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex gap-1">
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="Undo"
          disabled={!history.canUndo}
          focusableWhenDisabled
          onClick={history.undo}
        >
          <Undo2Icon aria-hidden="true" className="rtl:-scale-x-100" />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="Redo"
          disabled={!history.canRedo}
          focusableWhenDisabled
          onClick={history.redo}
        >
          <Redo2Icon aria-hidden="true" className="rtl:-scale-x-100" />
        </Button>
      </div>
      <DataGrid
        table={table}
        label="Plants"
        features={[history]}
        onCellsChange={(changes) => setRows((last) => applyGridChanges(last, changes, getRowId))}
      />
    </div>
  );
}
