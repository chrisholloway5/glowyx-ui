"use client";

import {
  type DataColumn,
  DataTableFilters,
  type DataTableState,
  facetCounts,
  filterRows,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useDataTable,
} from "glowyx-ui";
import { useEffect, useState } from "react";

interface Visit {
  id: string;
  city: string;
  ticket: string;
}

const cities = ["Porto", "Leeds", "Lyon", "Turin", "Ghent", "Malmö", "Graz", "Cork", "Split"];
const tickets = ["Adult", "Child", "Group"];
const visits: Visit[] = Array.from({ length: 2400 }, (_, index) => ({
  id: String(index + 1),
  city: cities[(index * 7 + Math.floor(index / 11)) % cities.length] as string,
  ticket: tickets[(index * 7) % 5 > 2 ? 1 : (index * 7) % 5 === 1 ? 2 : 0] as string,
}));
const columns: DataColumn<Visit>[] = [
  { id: "city", header: "City", filter: "choice" },
  {
    id: "ticket",
    header: "Ticket",
    filter: { kind: "choice", options: tickets.map((value) => ({ value, label: value })) },
  },
];

/** Stands in for a server. It has all the rows, so it can count them. */
async function find({ filters }: Pick<DataTableState, "filters">) {
  await new Promise((resolve) => setTimeout(resolve, 400));
  return answer(filters);
}
function answer(filters: DataTableState["filters"]) {
  const found = filterRows(visits, columns, filters);
  const count = (column: string) =>
    Object.fromEntries(facetCounts(visits, columns, { filters }, column));
  return {
    filters,
    rows: found.slice(0, 5),
    rowCount: found.length,
    counts: { city: count("city"), ticket: count("ticket") },
  };
}
async function loadCities() {
  await new Promise((resolve) => setTimeout(resolve, 700));
  return [...cities].sort().map((value) => ({ value, label: value }));
}

export default function DataTableFiltersServer() {
  const [shown, setShown] = useState(() => answer([]));
  const table = useDataTable({
    rows: shown.rows,
    rowCount: shown.rowCount,
    columns,
    getRowId: (visit) => visit.id,
    mode: "server",
    defaultState: { pageSize: 5 },
  });
  const { filters } = table.state;

  useEffect(() => {
    let current = true;
    find({ filters }).then((next) => {
      if (current) setShown(next);
    });
    return () => {
      current = false;
    };
  }, [filters]);

  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <DataTableFilters
        table={table}
        counts={shown.counts}
        loadOptions={{ city: loadCities }}
        className="min-h-10"
      />
      <Table aria-label="Visits" aria-busy={shown.filters !== filters}>
        <TableHeader>
          <TableRow>
            <TableHead>City</TableHead>
            <TableHead>Ticket</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className={shown.filters === filters ? undefined : "opacity-60"}>
          {table.pageRows.map(({ id, city, ticket }) => (
            <TableRow key={id}>
              <TableCell>{city}</TableCell>
              <TableCell>{ticket}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="text-muted-foreground text-sm" suppressHydrationWarning>
        {shown.rowCount.toLocaleString("en-GB")} visits
      </p>
    </div>
  );
}
