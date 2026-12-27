"use client";

import {
  applyGridChanges,
  Button,
  type DataColumn,
  DataGrid,
  type DataGridHandle,
  gridEditors,
  useDataTable,
  useGridClipboard,
} from "glowyx-ui";
import { ArrowDownToLineIcon, ArrowRightToLineIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface Slot {
  id: string;
  shelf: string;
  from: number | null;
  day: string | null;
  helper: string;
}

const slots: Slot[] = [
  { id: "1", shelf: "Shelf 1", from: 100, day: "2027-01-04", helper: "Mira" },
  { id: "2", shelf: "Shelf 2", from: 150, day: "2027-01-11", helper: "Kofi" },
  ...Array.from({ length: 5 }, (_, at) => ({
    id: String(at + 3),
    shelf: "",
    from: null,
    day: null,
    helper: "",
  })),
];

const columns: DataColumn<Slot>[] = [
  { id: "shelf", header: "Shelf", rowHeader: true, edit: "text", width: 130 },
  { id: "from", header: "From number", edit: "number", align: "end", width: 130 },
  { id: "day", header: "Counted on", edit: "date", width: 140 },
  { id: "helper", header: "By", edit: "text" },
];

const getRowId = (slot: Slot) => slot.id;

export default function DataGridClipboardFill() {
  const [rows, setRows] = useState(slots);
  const table = useDataTable({ rows, columns, getRowId, defaultState: { pageSize: "all" } });
  const clipboard = useGridClipboard<Slot>();
  const grid = useRef<DataGridHandle<Slot>>(null);
  // Only for this page: the two rows to go on from are marked from the start.
  useEffect(() => {
    grid.current?.select({ from: { id: "1", column: "shelf" }, to: { id: "2", column: "helper" } });
  }, []);
  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex flex-wrap gap-1">
        <Button size="sm" variant="ghost" onClick={() => clipboard.fillRange("down")}>
          <ArrowDownToLineIcon aria-hidden="true" />
          Fill down
        </Button>
        <Button size="sm" variant="ghost" onClick={() => clipboard.fillRange("end")}>
          <ArrowRightToLineIcon aria-hidden="true" className="rtl:-scale-x-100" />
          Fill across
        </Button>
      </div>
      <DataGrid
        table={table}
        label="Stocktaking"
        editors={gridEditors}
        features={[clipboard]}
        handleRef={grid}
        onCellsChange={(changes) => setRows((last) => applyGridChanges(last, changes, getRowId))}
      />
    </div>
  );
}
