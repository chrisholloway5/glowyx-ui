"use client";

import {
  CopyButton,
  type DataColumn,
  DataTableViews,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSortButton,
  type TableView,
  tableFromSearch,
  tableToSearch,
  useDataTable,
} from "glowyx-ui";
import { useState } from "react";

interface Trail {
  id: string;
  name: string;
  length: number;
  level: "Easy" | "Hard";
}

const trails: Trail[] = [
  { id: "t1", name: "Heron Loop", length: 4, level: "Easy" },
  { id: "t2", name: "Ridge Path", length: 17, level: "Hard" },
  { id: "t3", name: "Old Mill Way", length: 9, level: "Easy" },
  { id: "t4", name: "Granite Steps", length: 12, level: "Hard" },
  { id: "t5", name: "Fern Hollow", length: 6, level: "Easy" },
];

const columns: DataColumn<Trail>[] = [
  { id: "name", header: "Trail", sortable: true },
  { id: "level", header: "Level", sortable: true, filter: "choice" },
  { id: "length", header: "Length", sortable: true, align: "end" },
];

const level = (value: Trail["level"]) => [
  { id: value, field: "level", operator: "is", value: [value] },
];
const views: TableView[] = [
  { id: "all", name: "All trails", state: { filters: [], sort: [] } },
  { id: "easy", name: "Easy", state: { filters: level("Easy"), sort: [] } },
  {
    id: "long",
    name: "Hard, longest first",
    state: { filters: level("Hard"), sort: [{ column: "length", direction: "descending" }] },
  },
];

export default function DataTableViewsInTheAddress() {
  // In an app this is the query of the address, and changing it is a step of your router.
  const [query, setQuery] = useState("view=easy&level=Easy");
  const table = useDataTable({
    rows: trails,
    columns,
    getRowId: (trail) => trail.id,
    state: tableFromSearch(query, { columns }),
    onStateChange: (next) =>
      setQuery((search) => tableToSearch(next, { columns, search }).toString()),
  });
  const sort = table.state.sort[0];
  const link = `https://example.com/trails?${query}`;

  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <DataTableViews
        table={table}
        views={views}
        value={new URLSearchParams(query).get("view") ?? "all"}
        onValueChange={(view) =>
          setQuery((search) => {
            const params = new URLSearchParams(search);
            params.set("view", view);
            return params.toString();
          })
        }
      />
      <Table>
        <TableCaption className="sr-only">Trails</TableCaption>
        <TableHeader>
          <TableRow>
            {table.visibleColumns.map(({ id, header, align }) => (
              <TableHead
                key={id}
                numeric={align === "end"}
                sort={sort?.column === id ? sort.direction : undefined}
              >
                <TableSortButton onClick={() => table.toggleSort(id)}>{header}</TableSortButton>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map((trail) => (
            <TableRow key={trail.id}>
              <TableHead scope="row" className="font-normal text-foreground">
                {trail.name}
              </TableHead>
              <TableCell>{trail.level}</TableCell>
              <TableCell numeric>{trail.length} km</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="flex items-center gap-2 rounded-md bg-muted py-1 ps-3 pe-1">
        <code className="min-w-0 flex-1 break-all text-xs">{link}</code>
        <CopyButton value={link} label="Copy the link" shape="link" size="sm" />
      </div>
    </div>
  );
}
