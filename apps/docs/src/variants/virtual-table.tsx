import { type DataColumn, DataTable, useDataTable, useVirtualTable } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type virtual from "../content/items/virtual-table.ts";

const rows = Array.from({ length: 5000 }, (_, i) => ({ id: String(i + 1), level: (i * 37) % 100 }));
/** The end of a list, which is short enough to be drawn whole. */
const last = rows.slice(-3);
type Row = (typeof rows)[number];

const columns: DataColumn<Row>[] = [
  { id: "id", header: "Reading", rowHeader: true },
  { id: "level", header: "Level", align: "end", cell: ({ level }) => `${level} %` },
];

export default function VirtualTableVariant({ size, more, state }: CombinationOf<typeof virtual>) {
  const feature = useVirtualTable<Row>({
    estimate: { sm: 32, md: 40, lg: 52 }[size],
    hasMore: more === "loads-at-end" && state !== "at-end",
    loadingMore: state === "loading-more",
  });
  const table = useDataTable({
    rows: state === "ready" ? rows : last,
    columns,
    getRowId: (row) => row.id,
    defaultState: { pageSize: "all" },
  });
  return (
    <DataTable
      table={table}
      label={`${size}, ${more}, ${state}`}
      features={[feature]}
      size={size}
      surface="card"
      stickyHeader
      maxHeight="15rem"
      className="w-64 max-w-full"
    />
  );
}
