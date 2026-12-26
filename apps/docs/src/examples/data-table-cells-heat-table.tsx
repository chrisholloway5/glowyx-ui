"use client";

import { type DataColumn, DataTable, NumberCell, useDataTable } from "glowyx-ui";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** How many people came, by the hour and the day. */
const visits = [
  { hour: "9 to 11", people: [42, 38, 51, 47, 60, 118, 96] },
  { hour: "11 to 13", people: [75, 70, 82, 79, 104, 236, 251] },
  { hour: "13 to 15", people: [88, 84, 97, 91, 133, 312, 298] },
  { hour: "15 to 17", people: [64, 59, 73, 80, 142, 287, 264] },
  { hour: "17 to 19", people: [31, 27, 35, 58, 169, 154, 72] },
];
type Row = (typeof visits)[number];

// One scale for the whole table, so that a colour means the same in every column.
const all = visits.flatMap(({ people }) => people);
const scale = { min: Math.min(...all), max: Math.max(...all) };

const columns: DataColumn<Row>[] = [
  { id: "hour", header: "Hour", rowHeader: true },
  ...days.map(
    (day, i): DataColumn<Row> => ({
      id: day,
      header: day,
      align: "end",
      sortable: true,
      value: ({ people }) => people[i],
      cell: ({ people }) => <NumberCell value={people[i]} scale={scale} />,
    }),
  ),
];

export default function DataTableCellsHeatTableExample() {
  const table = useDataTable({ rows: visits, columns, getRowId: ({ hour }) => hour });

  return (
    <DataTable
      table={table}
      caption="Visitors by hour and day"
      lines="none"
      size="sm"
    />
  );
}
