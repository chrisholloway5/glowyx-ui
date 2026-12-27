"use client";

import {
  applyGridChanges,
  type DataColumn,
  DataGrid,
  DataGridNextError,
  DataGridStatus,
  gridEditors,
  useDataTable,
} from "glowyx-ui";
import { useState } from "react";

interface Shift {
  id: string;
  person: string;
  day: string | null;
  hours: number | null;
  mail: string;
}

const shifts: Shift[] = [
  { id: "1", person: "Mira Olsen", day: "2027-04-05", hours: 8, mail: "mira@example.com" },
  { id: "2", person: "Tomas Reyes", day: "2027-04-05", hours: 14, mail: "tomas@example.com" },
  { id: "3", person: "Ada Lindqvist", day: null, hours: 6, mail: "ada@example.com" },
  { id: "4", person: "Kofi Mensah", day: "2027-04-06", hours: 7.5, mail: "kofi.example.com" },
  { id: "5", person: "Yuki Tanabe", day: "2027-04-07", hours: 8, mail: "yuki@example.com" },
];

const columns: DataColumn<Shift>[] = [
  {
    id: "person",
    header: "Person",
    rowHeader: true,
    edit: "text",
    width: 170,
    validate: (value) => (value ? undefined : "Whose shift is it?"),
  },
  {
    id: "day",
    header: "Day",
    edit: "date",
    width: 140,
    validate: (value) => (value ? undefined : "The shift needs a day"),
  },
  {
    id: "hours",
    header: "Hours",
    edit: "number",
    align: "end",
    width: 90,
    validate: (value) => (Number(value) > 10 ? "At most 10 hours a day" : undefined),
  },
  {
    id: "mail",
    header: "E-mail",
    edit: "text",
    validate: (value) => (String(value).includes("@") ? undefined : "An address has an @"),
  },
];

const getRowId = (shift: Shift) => shift.id;

export default function DataGridEditingChecks() {
  const [rows, setRows] = useState(shifts);
  const table = useDataTable({ rows, columns, getRowId, defaultState: { pageSize: "all" } });
  return (
    <DataGrid
      table={table}
      label="Shifts"
      editors={gridEditors}
      onCellsChange={(changes) => setRows((last) => applyGridChanges(last, changes, getRowId))}
      className="w-full"
    >
      <DataGridStatus>
        <DataGridNextError />
      </DataGridStatus>
    </DataGrid>
  );
}
