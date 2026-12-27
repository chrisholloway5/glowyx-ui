"use client";

import {
  applyGridChanges,
  Button,
  type DataColumn,
  DataGrid,
  type DataGridHandle,
  DataGridStatus,
  useDataTable,
  useGridClipboard,
} from "glowyx-ui";
import { useRef, useState } from "react";

interface Reading {
  id: string;
  place: string;
  morning: number | string | null;
  evening: number | string | null;
}

const blank = (id: number): Reading => ({
  id: String(id),
  place: "",
  morning: null,
  evening: null,
});

const columns: DataColumn<Reading>[] = [
  { id: "id", header: "Number", width: 90 },
  { id: "place", header: "Place", rowHeader: true, edit: "text" },
  { id: "morning", header: "Morning", edit: "number", align: "end", width: 110 },
  { id: "evening", header: "Evening", edit: "number", align: "end", width: 110 },
];

const getRowId = (reading: Reading) => reading.id;

/** What somebody might have copied in a spreadsheet: 80 lines of three cells, one of them unreadable. */
const lines = Array.from({ length: 80 }, (_, at) =>
  [`Well ${at + 1}`, at === 6 ? "dry" : 12 + (at % 7) / 2, 15 + (at % 5) / 2].join("\t"),
).join("\n");

export default function DataGridClipboardLargePaste() {
  const [rows, setRows] = useState(() => [
    { ...blank(1), place: "Spring", morning: 9.5, evening: 10.5 },
    ...Array.from({ length: 5 }, (_, at) => blank(at + 2)),
  ]);
  const table = useDataTable({ rows, columns, getRowId, defaultState: { pageSize: "all" } });
  const grid = useRef<DataGridHandle<Reading>>(null);
  const clipboard = useGridClipboard<Reading>({
    onAddRows: (count) =>
      setRows((last) => [
        ...last,
        ...Array.from({ length: count }, (_, at) => blank(last.length + at + 1)),
      ]),
  });
  return (
    <DataGrid
      table={table}
      label="Water temperatures"
      height="18rem"
      features={[clipboard]}
      handleRef={grid}
      defaultActive={{ id: "1", column: "place" }}
      onCellsChange={(changes) => setRows((last) => applyGridChanges(last, changes, getRowId))}
      className="w-full"
    >
      <DataGridStatus>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            grid.current?.focus({ id: "2", column: "place" });
            clipboard.paste(lines);
          }}
        >
          Paste 80 lines
        </Button>
      </DataGridStatus>
    </DataGrid>
  );
}
