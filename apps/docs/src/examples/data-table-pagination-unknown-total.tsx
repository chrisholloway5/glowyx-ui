"use client";

import {
  type DataColumn,
  DataTablePagination,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  useDataTable,
} from "glowyx-ui";
import { useEffect, useState } from "react";

interface LogLine {
  id: string;
  time: string;
  text: string;
}

const texts = ["Door opened", "Heating on", "Light off", "Window closed", "Door locked"];
const log: LogLine[] = Array.from({ length: 23 }, (_, index) => ({
  id: String(index),
  time: `${String(21 - Math.floor(index / 2)).padStart(2, "0")}:${index % 2 ? "10" : "40"}`,
  text: texts[(index * 3) % texts.length] as string,
}));
const columns: DataColumn<LogLine>[] = [
  { id: "time", header: "Time" },
  { id: "text", header: "What happened" },
];

/** Stands in for a server that asks for one row more than it gives, and so knows whether more follow. */
async function load(page: number, size: number) {
  await new Promise((resolve) => setTimeout(resolve, 600));
  const from = (page - 1) * size;
  return { rows: log.slice(from, from + size), hasNext: log.length > from + size };
}

export default function DataTablePaginationUnknownTotal() {
  const [answer, setAnswer] = useState({ rows: log.slice(0, 5), hasNext: true, page: 1 });
  const table = useDataTable({
    rows: answer.rows,
    columns,
    getRowId: (line) => line.id,
    mode: "server",
    defaultState: { pageSize: 5 },
  });
  const { page } = table.state;

  useEffect(() => {
    // The answer for a page that people have left again comes too late.
    let current = true;
    load(page, 5).then((next) => {
      if (current) setAnswer({ ...next, page });
    });
    return () => {
      current = false;
    };
  }, [page]);
  const loading = answer.page !== page;

  return (
    <div className="flex w-full max-w-lg flex-col gap-4">
      <Table aria-label="Log of the house" aria-busy={loading}>
        <TableHeader>
          <TableRow>
            <TableHead className="w-24">Time</TableHead>
            <TableHead>What happened</TableHead>
          </TableRow>
        </TableHeader>
        {/* The old page stays until the new one is there. */}
        <TableBody className={loading ? "opacity-60" : undefined}>
          {table.pageRows.map((line) => (
            <TableRow key={line.id}>
              <TableCell className="tabular-nums">{line.time}</TableCell>
              <TableCell>{line.text}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <DataTablePagination
        table={table}
        label="Pages of the log"
        variant="simple"
        size="sm"
        pageSizes={false}
        hasNext={answer.hasNext}
        loading={loading}
      />
    </div>
  );
}
