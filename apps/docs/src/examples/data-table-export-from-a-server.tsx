"use client";

import {
  type DataColumn,
  DataTableExport,
  type DataTableState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useDataTable,
} from "glowyx-ui";

interface Reading {
  id: string;
  station: string;
  litres: number;
}

const stations = ["Mill bridge", "Upper lock", "Old harbour", "Weir"];
const readings: Reading[] = Array.from({ length: 340 }, (_, i) => ({
  id: `r${i}`,
  station: stations[i % stations.length] ?? "",
  litres: 1200 + ((i * 37) % 460),
}));

/** Stands for your server, which has every row and sends the page or all of them. */
async function fetchReadings({ page, pageSize }: DataTableState, signal: AbortSignal) {
  await new Promise((done) => setTimeout(done, 1500));
  signal.throwIfAborted();
  return pageSize === "all" ? readings : readings.slice((page - 1) * pageSize, page * pageSize);
}

const columns: DataColumn<Reading>[] = [
  { id: "station", header: "Station" },
  { id: "litres", header: "Litres a second", align: "end" },
];

export default function DataTableExportFromAServer() {
  const table = useDataTable({
    rows: readings.slice(0, 5),
    rowCount: readings.length,
    columns,
    getRowId: (reading) => reading.id,
    mode: "server",
  });
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">5 of 340 readings</p>
        <DataTableExport
          table={table}
          fileName="river"
          formats={["csv", "json"]}
          loadAll={(state, { signal }) => fetchReadings(state, signal)}
        />
      </div>
      <Table aria-label="Readings">
        <TableHeader>
          <TableRow>
            <TableHead>Station</TableHead>
            <TableHead numeric>Litres a second</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.pageRows.map(({ id, station, litres }) => (
            <TableRow key={id}>
              <TableCell>{station}</TableCell>
              <TableCell numeric>{litres}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
