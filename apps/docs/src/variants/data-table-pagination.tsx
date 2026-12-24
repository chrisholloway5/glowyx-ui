import { type DataColumn, DataTablePagination, useDataTable } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type pagination from "../content/items/data-table-pagination.ts";

const rows = Array.from({ length: 236 }, (_, index) => ({ id: String(index + 1) }));
const columns: DataColumn<{ id: string }>[] = [{ id: "id", header: "Number" }];
const pages = { first: 1, middle: 4, last: 10, "unknown-total": 3, "one-page": 1 };

export default function DataTablePaginationVariant({
  variant,
  size,
  selected,
  state,
}: CombinationOf<typeof pagination>) {
  const isUnknown = state === "unknown-total";
  const page = pages[state];
  const table = useDataTable({
    rows: isUnknown ? rows.slice(50, 75) : state === "one-page" ? rows.slice(0, 8) : rows,
    columns,
    getRowId: (row) => row.id,
    mode: isUnknown ? "server" : "client",
    selectionMode: "multiple",
    defaultState: { pageSize: 25, page, selected: selected === "on" ? ["1", "2", "3"] : [] },
  });
  return (
    <div className="w-[52rem] max-w-full">
      <DataTablePagination
        table={table}
        label={`${variant}, ${size}, ${selected}, ${state}`}
        variant={variant}
        size={size}
      />
    </div>
  );
}
