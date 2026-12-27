"use client";

import { applyGridChanges, type DataColumn, DataGrid, gridEditors, useDataTable } from "glowyx-ui";
import { useState } from "react";

interface Job {
  id: string;
  room: string;
  hours: number | null;
  state: string;
  done: boolean;
  due: string | null;
  note: string;
  tools: string[];
  plan: string;
}

const jobs: Job[] = [
  {
    id: "1",
    room: "Kitchen",
    hours: 6.5,
    state: "started",
    done: false,
    due: "2027-03-12",
    note: "Two coats.\nLet the first one dry for a night.",
    tools: ["roller", "tape"],
    plan: "https://example.com/plans/kitchen",
  },
  {
    id: "2",
    room: "Hall",
    hours: 3,
    state: "planned",
    done: false,
    due: "2027-03-19",
    note: "",
    tools: ["ladder"],
    plan: "",
  },
  {
    id: "3",
    room: "Bedroom",
    hours: 4,
    state: "finished",
    done: true,
    due: "2027-02-26",
    note: "The window sticks.",
    tools: ["roller", "sander"],
    plan: "https://example.com/plans/bedroom",
  },
  {
    id: "4",
    room: "Stairs",
    hours: null,
    state: "planned",
    done: false,
    due: null,
    note: "",
    tools: [],
    plan: "",
  },
];

const states = [
  { value: "planned", label: "Planned" },
  { value: "started", label: "Started" },
  { value: "finished", label: "Finished" },
];

const columns: DataColumn<Job>[] = [
  { id: "room", header: "Room", rowHeader: true, edit: "text", width: 120 },
  { id: "hours", header: "Hours", edit: "number", align: "end", width: 80 },
  {
    id: "state",
    header: "State",
    edit: "select",
    filter: { kind: "choice", options: states },
    width: 120,
  },
  { id: "done", header: "Paid", edit: "checkbox", align: "center", width: 70 },
  { id: "due", header: "Due", edit: "date", width: 130 },
  { id: "note", header: "Note", edit: "long-text", width: 190 },
  { id: "tools", header: "Tools", edit: "tags", width: 160 },
  { id: "plan", header: "Plan", edit: "link", width: 260 },
];

const getRowId = (job: Job) => job.id;

export default function DataGridEditingEveryEditor() {
  const [rows, setRows] = useState(jobs);
  const table = useDataTable({ rows, columns, getRowId, defaultState: { pageSize: "all" } });
  return (
    <DataGrid
      table={table}
      label="Rooms to paint"
      editors={gridEditors}
      onCellsChange={(changes) => setRows((last) => applyGridChanges(last, changes, getRowId))}
      className="w-full"
    />
  );
}
