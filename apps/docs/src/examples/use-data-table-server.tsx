"use client";

import {
  Button,
  type DataColumn,
  type DataTableState,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSortButton,
  useDataTable,
} from "glowyx-ui";
import { useEffect, useState } from "react";

interface Parcel {
  id: string;
  weight: number;
}

// Stands in for your server, which has 5,000 parcels and sends one page of them.
const parcels: Parcel[] = Array.from({ length: 5000 }, (_, i) => ({
  id: `P-${10000 + i}`,
  weight: ((i * 37) % 290) / 10 + 1,
}));
async function askServer({ sort, page, pageSize }: DataTableState) {
  await new Promise((resolve) => setTimeout(resolve, 600));
  const sign = sort[0]?.direction === "descending" ? -1 : 1;
  const sorted = sort[0] ? [...parcels].sort((a, b) => sign * (a.weight - b.weight)) : parcels;
  const size = pageSize === "all" ? parcels.length : pageSize;
  return { rows: sorted.slice((page - 1) * size, page * size), total: parcels.length };
}

const columns: DataColumn<Parcel>[] = [
  { id: "id", header: "Parcel" },
  { id: "weight", header: "Weight in kg", sortable: true },
];
const nothing: Parcel[] = [];

export default function UseDataTableServer() {
  const [answer, setAnswer] = useState<Awaited<ReturnType<typeof askServer>>>();
  const [loading, setLoading] = useState(true);
  const table = useDataTable({
    mode: "server",
    rows: answer?.rows ?? nothing,
    rowCount: answer?.total,
    columns,
    getRowId: (parcel) => parcel.id,
    defaultState: { pageSize: 5 },
  });
  const { state, pageCount = 1 } = table;

  useEffect(() => {
    let current = true;
    setLoading(true);
    askServer(state).then((next) => {
      // An answer that comes late belongs to a page people have left.
      if (!current) return;
      setAnswer(next);
      setLoading(false);
    });
    return () => {
      current = false;
    };
  }, [state]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Table aria-busy={loading}>
        <TableCaption className="sr-only">Parcels</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Parcel</TableHead>
            <TableHead className="text-end" sort={state.sort[0]?.direction}>
              <TableSortButton onClick={() => table.toggleSort("weight")}>
                Weight in kg
              </TableSortButton>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="h-50">
          {table.pageRows.map((parcel) => (
            <TableRow key={parcel.id}>
              <TableHead scope="row" className="font-normal text-foreground">
                {parcel.id}
              </TableHead>
              <TableCell className="text-end tabular-nums">{parcel.weight.toFixed(1)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          size="sm"
          variant="outline"
          disabled={state.page === 1}
          focusableWhenDisabled
          onClick={() => table.setPage(state.page - 1)}
        >
          Previous
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={state.page === pageCount}
          focusableWhenDisabled
          onClick={() => table.setPage(state.page + 1)}
        >
          Next
        </Button>
        <p role="status" className="text-muted-foreground text-sm">
          {loading ? "Loading" : `Page ${state.page} of ${pageCount}`}
        </p>
      </div>
    </div>
  );
}
