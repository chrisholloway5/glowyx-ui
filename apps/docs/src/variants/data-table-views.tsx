import { type DataColumn, DataTableViews, type TableView, useDataTable } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type dataTableViews from "../content/items/data-table-views.ts";

interface Row {
  id: string;
  status: string;
}
const rows: Row[] = [{ id: "1", status: "Late" }];
const columns: DataColumn<Row>[] = [
  { id: "status", header: "Status", sortable: true, filter: "choice" },
];
const late = [{ id: "late", field: "status", operator: "is", value: ["Late"] }];
const nothing = () => {};

export default function DataTableViewsVariant({
  display,
  size,
  state,
}: CombinationOf<typeof dataTableViews>) {
  const isChanged = state === "changed";
  const views: TableView[] = [
    { id: "all", name: "All", count: 48, locked: state === "locked", state: { filters: [] } },
    { id: "late", name: "Late", count: 5, state: { filters: late } },
    { id: "newest", name: "Newest", state: { filters: [] } },
  ];
  const table = useDataTable({
    rows,
    columns,
    getRowId: (row) => row.id,
    defaultState: isChanged ? { filters: late } : undefined,
  });
  return (
    <DataTableViews
      table={table}
      views={views}
      display={display}
      size={size}
      onUpdate={nothing}
      onCreate={nothing}
      onRename={nothing}
      onDelete={nothing}
      className={display === "tabs" ? "w-72" : undefined}
    />
  );
}
