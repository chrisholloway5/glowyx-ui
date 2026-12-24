import {
  type DataColumn,
  DataTableViews,
  type TableView,
  useDataTable,
  useSavedViews,
  useStoredTable,
} from "glowyx-ui";

const columns: DataColumn<{ id: string }>[] = ["a", "b", "c", "d"].map((id) => ({
  id,
  header: id,
  sortable: true,
}));
const names = ["Everything", "Late ones", "Largest first", "This month", "Without an owner", "Old"];
const defaults: TableView[] = names.map((name, i) => ({
  id: `v${i}`,
  name,
  state: { search: i ? name : "" },
}));
const rows = [{ id: "1" }];

/** Views and columns that are kept in the browser. */
export function Kept() {
  const views = useSavedViews({ storageKey: "e2e-views", defaults });
  const table = useDataTable({
    rows,
    columns,
    getRowId: ({ id }) => id,
    ...useStoredTable({ storageKey: "e2e-table" }),
  });
  return (
    <>
      <div data-testid="box" style={{ width: 360 }}>
        <DataTableViews table={table} {...views} />
      </div>
      <button type="button" onClick={() => table.setSearch("other")}>
        Change
      </button>
      <button type="button" onClick={() => table.setHidden(["b", "c"])}>
        Hide two
      </button>
      <output>{table.visibleColumns.map(({ id }) => id).join(" ")}</output>
      <samp>{table.state.search}</samp>
    </>
  );
}
