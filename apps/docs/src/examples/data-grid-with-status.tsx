"use client";

import {
  applyGridChanges,
  type DataColumn,
  DataGrid,
  DataGridStatus,
  DataTableSearch,
  useDataTable,
} from "glowyx-ui";
import { useState } from "react";

interface Seat {
  id: string;
  guest: string;
  table: number | null;
  meal: string;
}

const guests: Seat[] = [
  { id: "1", guest: "Mira Olsen", table: 1, meal: "Fish" },
  { id: "2", guest: "Tomas Reyes", table: 1, meal: "Lentil roast" },
  { id: "3", guest: "Ada Lindqvist", table: 2, meal: "Fish" },
  { id: "4", guest: "Kofi Mensah", table: 2, meal: "Lentil roast" },
  { id: "5", guest: "Yuki Tanabe", table: 3, meal: "Lentil roast" },
  { id: "6", guest: "Leon Baptiste", table: null, meal: "" },
];

const columns: DataColumn<Seat>[] = [
  { id: "guest", header: "Guest", rowHeader: true, edit: "text", sortable: true, width: 200 },
  { id: "table", header: "Table", edit: "number", align: "end", sortable: true, width: 110 },
  { id: "meal", header: "Meal", edit: "text" },
];

const getRowId = (seat: Seat) => seat.id;
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

export default function DataGridWithStatus() {
  const [rows, setRows] = useState(guests);
  const table = useDataTable({ rows, columns, getRowId, defaultState: { pageSize: "all" } });
  return (
    <div className="flex w-full flex-col gap-3">
      <DataTableSearch table={table} label="Search guests" />
      <DataGrid
        table={table}
        label="Guests"
        onCellsChange={async (changes) => {
          await wait(800);
          // The cells give their old values back, and say why.
          if (changes.some(({ column, value }) => column === "table" && Number(value) > 12)) {
            throw new Error("There are only 12 tables.");
          }
          setRows((last) => applyGridChanges(last, changes, getRowId));
        }}
      >
        <DataGridStatus total={rows.length}>Changes are saved at once</DataGridStatus>
      </DataGrid>
    </div>
  );
}
