"use client";

import {
  BooleanCell,
  type DataColumn,
  DataTable,
  DateCell,
  NumberCell,
  PersonCell,
  TagsCell,
  useDataTable,
} from "glowyx-ui";

interface Reading {
  id: string;
  station: string;
  keeper: string | null;
  rain: number | null;
  change: number;
  read: string | null;
  isOpen: boolean | null;
  notes: string[];
}

const readings: Reading[] = [
  {
    id: "1",
    station: "Upper lake",
    keeper: "Ines Moreau",
    rain: 0,
    change: 0.04,
    read: "2026-12-20",
    isOpen: true,
    notes: ["Frost"],
  },
  {
    id: "2",
    station: "Old mill",
    keeper: null,
    rain: null,
    // What a sum over nothing gives.
    change: Number.NaN,
    read: null,
    isOpen: null,
    notes: [],
  },
  {
    id: "3",
    station: "Bridge",
    keeper: "Tariq Aziz",
    rain: 14.2,
    change: -0.12,
    read: "2026-12-21",
    isOpen: false,
    notes: ["Wind", "New sensor", "Read by hand"],
  },
];

const columns: DataColumn<Reading>[] = [
  { id: "station", header: "Station", rowHeader: true },
  { id: "keeper", header: "Keeper", cell: ({ keeper }) => <PersonCell name={keeper} /> },
  {
    id: "rain",
    header: "Rain",
    align: "end",
    cell: ({ rain }) => (
      <NumberCell value={rain} format={{ style: "unit", unit: "millimeter" }} />
    ),
  },
  {
    id: "change",
    header: "Change",
    align: "end",
    cell: ({ change }) => <NumberCell value={change} percent signed />,
  },
  { id: "read", header: "Read on", cell: ({ read }) => <DateCell value={read} /> },
  { id: "isOpen", header: "Open", cell: ({ isOpen }) => <BooleanCell value={isOpen} /> },
  {
    id: "notes",
    header: "Notes",
    value: ({ notes }) => notes.join(", "),
    cell: ({ notes }) => <TagsCell tags={notes} label="Notes" max={1} />,
  },
];

export default function DataTableCellsMissingValuesExample() {
  const table = useDataTable({ rows: readings, columns, getRowId: ({ id }) => id });

  return <DataTable table={table} label="Readings" />;
}
