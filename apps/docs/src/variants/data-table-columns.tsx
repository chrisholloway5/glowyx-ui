import { ColumnList, type DataColumn, useDataTable } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type settings from "../content/items/data-table-columns.ts";

interface Row {
  id: string;
}
const rows: Row[] = [];
const columns: DataColumn<Row>[] = [
  { id: "name", header: "Room", hideable: false },
  { id: "floor", header: "Floor" },
  { id: "seats", header: "Seats" },
  { id: "price", header: "Price" },
];

export default function DataTableColumnsVariant({
  size,
  reorder,
  pinning,
  state,
}: CombinationOf<typeof settings>) {
  const table = useDataTable({
    rows,
    columns,
    getRowId: (row) => row.id,
    defaultState: {
      hidden: state === "some-hidden" ? ["floor", "price"] : [],
      sort: state === "some-hidden" ? [{ column: "price", direction: "ascending" }] : [],
      pinned: { start: pinning === "on" ? ["name"] : [], end: [] },
    },
  });
  return (
    <div className="w-72">
      <ColumnList
        table={table}
        label={`${size}, reorder ${reorder}, pinning ${pinning}, ${state}`}
        size={size}
        reorder={reorder === "on"}
        pinning={pinning === "on"}
        search={state === "searching"}
      />
    </div>
  );
}
