import { type DataColumn, DataTable, useDataTable } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type table from "../content/items/data-table.ts";

const rows = [
  { id: "1", room: "Garden", floor: 0, price: 84 },
  { id: "2", room: "Attic", floor: 3, price: 62 },
  { id: "3", room: "Harbour", floor: 1, price: 120 },
];
type Row = (typeof rows)[number];
const none: Row[] = [];

const columns: DataColumn<Row>[] = [
  { id: "room", header: "Room", rowHeader: true, sortable: true },
  { id: "floor", header: "Floor", align: "end" },
  { id: "price", header: "Price", align: "end", sortable: true, cell: ({ price }) => `€${price}` },
];

export default function DataTableVariant({
  size,
  lines,
  surface,
  selection,
  state,
}: CombinationOf<typeof table>) {
  const model = useDataTable({
    rows: state === "loading" || state === "empty" ? none : rows,
    columns,
    getRowId: (row) => row.id,
    selectionMode: selection,
    defaultState: {
      sort: [{ column: "price", direction: "ascending" }],
      selected: selection === "none" ? [] : ["3"],
    },
  });
  return (
    <DataTable
      table={model}
      label={`${size}, ${lines}, ${surface}, ${selection}, ${state}`}
      size={size}
      lines={lines}
      surface={surface}
      loading={state === "loading" || state === "refreshing"}
      loadingRows={3}
      error={state === "error" ? "The prices couldn't be loaded." : undefined}
      onRetry={() => {}}
      className="w-80 max-w-full"
    />
  );
}
