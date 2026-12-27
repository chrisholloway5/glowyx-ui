"use client";

import { type DataColumn, DataTable, useDataTable } from "glowyx-ui";

interface Station {
  id: string;
  name: string;
  total: number;
  months: number[];
}

const names = ["Harbour", "Old Town", "Hill Road", "Airport", "University", "Lakeside"];
const stations: Station[] = names.map((name, i) => {
  const months = Array.from({ length: 12 }, (_, month) => 180 + ((i * 97 + month * 61) % 640));
  return { id: name, name, months, total: months.reduce((sum, each) => sum + each, 0) };
});
const monthNames =
  "January February March April May June July August September October November December".split(
    " ",
  );
const count = new Intl.NumberFormat("en");

const columns: DataColumn<Station>[] = [
  { id: "name", header: "Station", rowHeader: true, sortable: true },
  ...["First", "Second", "Third", "Fourth"].map((quarter, q) => ({
    id: quarter,
    header: `${quarter} quarter`,
    columns: monthNames.slice(q * 3, q * 3 + 3).map(
      (month, m): DataColumn<Station> => ({
        id: month,
        header: month,
        align: "end",
        sortable: true,
        value: ({ months }) => months[q * 3 + m],
      }),
    ),
  })),
  {
    id: "total",
    header: "Year",
    align: "end",
    sortable: true,
    cell: ({ total }) => <span suppressHydrationWarning>{count.format(total)}</span>,
  },
];

export default function DataTablePinned() {
  const table = useDataTable({
    rows: stations,
    columns,
    getRowId: (station) => station.id,
    defaultState: { pinned: { start: ["name"], end: ["total"] } },
  });
  return <DataTable table={table} caption="Passengers a day, by month" lines="grid" size="sm" />;
}
