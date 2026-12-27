"use client";

import {
  Button,
  type DataColumn,
  DataGrid,
  type DataGridHandle,
  type GridChange,
  useDataTable,
} from "glowyx-ui";
import { useRef, useState } from "react";

/** One sensor. Only what somebody has corrected is kept: the rest is reckoned from its number. */
interface Sensor {
  id: string;
  corrected?: Record<string, unknown>;
}

const sensors: Sensor[] = Array.from({ length: 100_000 }, (_, i) => ({ id: String(i + 1) }));

const columns: DataColumn<Sensor>[] = [
  {
    id: "sensor",
    header: "Sensor",
    rowHeader: true,
    width: 120,
    value: ({ id }) => `S-${id.padStart(6, "0")}`,
  },
  ...Array.from({ length: 199 }, (_, day): DataColumn<Sensor> => {
    const id = `day-${day + 1}`;
    return {
      id,
      header: `Day ${day + 1}`,
      edit: "number",
      align: "end",
      width: 90,
      value: (row) =>
        (row.corrected?.[id] as number | undefined) ??
        ((Number(row.id) * 7919 + day * 104_729) % 400) / 10,
    };
  }),
];

function correct(rows: Sensor[], changes: readonly GridChange[]): Sensor[] {
  const next = new Map<string, Record<string, unknown>>();
  for (const { id, column, value } of changes) {
    next.set(id, { ...next.get(id), [column]: value });
  }
  return rows.map((row) =>
    next.has(row.id) ? { ...row, corrected: { ...row.corrected, ...next.get(row.id) } } : row,
  );
}

export default function DataGridWide() {
  const [rows, setRows] = useState(sensors);
  const grid = useRef<DataGridHandle<Sensor>>(null);
  const table = useDataTable({
    rows,
    columns,
    getRowId: (sensor) => sensor.id,
    defaultState: { pageSize: "all", pinned: { start: ["sensor"], end: [] } },
  });
  return (
    <div className="flex w-full flex-col items-start gap-3">
      <Button
        variant="outline"
        onClick={() => grid.current?.focus({ id: "50000", column: "day-100" })}
      >
        Go to sensor 50000 on day 100
      </Button>
      <DataGrid
        table={table}
        label="Temperatures"
        size="sm"
        height="20rem"
        handleRef={grid}
        onCellsChange={(changes) => setRows((last) => correct(last, changes))}
        className="w-full"
      />
    </div>
  );
}
