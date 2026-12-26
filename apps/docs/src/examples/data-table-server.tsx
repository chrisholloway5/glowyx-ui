"use client";

import {
  type DataColumn,
  DataTable,
  DataTablePagination,
  DataTableSearch,
  type DataTableState,
  DataTableToolbar,
  Switch,
  useDataTable,
} from "glowyx-ui";
import { useEffect, useState } from "react";

interface Parcel {
  id: string;
  town: string;
  weight: number;
}

// Stands in for your server, which has 5,000 parcels and sends one page of them.
const towns = ["Bremen", "Porto", "Leeds", "Turin", "Ghent", "Malmö", "Kraków"];
const parcels: Parcel[] = Array.from({ length: 5000 }, (_, i) => ({
  id: `P-${10000 + i}`,
  town: towns[(i * 5) % towns.length] as string,
  weight: ((i * 37) % 290) / 10 + 1,
}));
async function askServer({ search, sort, page, pageSize }: DataTableState, isDown: boolean) {
  await new Promise((resolve) => setTimeout(resolve, 700));
  if (isDown) throw new Error("The server doesn't answer.");
  const { column, direction } = sort[0] ?? { column: "id", direction: "ascending" };
  const key = column as keyof Parcel;
  const sign = direction === "descending" ? -1 : 1;
  const wanted = search.trim().toLowerCase();
  const found = parcels
    .filter(({ id, town }) => `${id} ${town}`.toLowerCase().includes(wanted))
    .sort((a, b) => sign * (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0));
  const size = pageSize === "all" ? found.length : pageSize;
  return { rows: found.slice((page - 1) * size, page * size), total: found.length };
}

const columns: DataColumn<Parcel>[] = [
  { id: "id", header: "Parcel", rowHeader: true, sortable: true },
  { id: "town", header: "Town", sortable: true },
  {
    id: "weight",
    header: "Weight",
    align: "end",
    sortable: true,
    cell: ({ weight }) => `${weight.toFixed(1)} kg`,
  },
];
const nothing: Parcel[] = [];

export default function DataTableServer() {
  const [answer, setAnswer] = useState<Awaited<ReturnType<typeof askServer>>>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [isDown, setDown] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const table = useDataTable({
    mode: "server",
    rows: answer?.rows ?? nothing,
    rowCount: answer?.total,
    columns,
    getRowId: (parcel) => parcel.id,
    defaultState: { pageSize: 5 },
  });
  const { state } = table;

  // biome-ignore lint/correctness/useExhaustiveDependencies: another attempt asks the same again.
  useEffect(() => {
    let current = true;
    setLoading(true);
    askServer(state, isDown)
      .then((next) => {
        // An answer that comes late belongs to a page people have left.
        if (!current) return;
        setAnswer(next);
        setError(undefined);
      })
      .catch((reason: Error) => current && setError(reason.message))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [state, isDown, attempt]);

  return (
    <div className="flex w-full flex-col gap-3">
      <DataTableToolbar>
        <DataTableSearch table={table} label="Search parcels" />
        <label className="ms-auto flex items-center gap-2 text-sm">
          Server is down
          <Switch checked={isDown} onCheckedChange={setDown} />
        </label>
      </DataTableToolbar>
      <DataTable
        table={table}
        label="Parcels"
        loading={loading}
        error={error}
        onRetry={() => setAttempt(attempt + 1)}
      />
      <DataTablePagination table={table} label="Pages of parcels" pageSizes={[5, 10, 25]} />
    </div>
  );
}
