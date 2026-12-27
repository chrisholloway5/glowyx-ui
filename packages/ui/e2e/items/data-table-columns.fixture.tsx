import { ColumnList, type DataColumn, DataTable, DataTableColumns, useDataTable } from "glowyx-ui";
import { createRoot } from "react-dom/client";

interface Row {
  id: string;
}
const rows: Row[] = [{ id: "1" }, { id: "2" }];
const columns: DataColumn<Row>[] = [
  { id: "id", header: "Number", rowHeader: true, hideable: false },
  ...["Floor", "Seats", "Price", "View"].map((header) => ({
    id: header.toLowerCase(),
    header,
    value: () => 1,
  })),
];

function Popup() {
  const table = useDataTable({
    rows,
    columns,
    getRowId: ({ id }) => id,
    defaultState: { pinned: { start: ["id"], end: [] } },
  });
  return (
    <>
      <DataTableColumns table={table} />
      <DataTable table={table} label="Rooms" />
    </>
  );
}

function Alone() {
  const table = useDataTable({
    rows,
    columns,
    getRowId: ({ id }) => id,
    defaultState: { pinned: { start: ["id"], end: [] } },
  });
  return (
    <div id="alone" style={{ width: 300 }}>
      <ColumnList table={table} />
      <output>{table.visibleColumns.map(({ id }) => id).join(" ")}</output>
    </div>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("no root");
createRoot(root).render(
  <div style={{ display: "flex", flexDirection: "column", gap: 24, padding: 16 }}>
    <Popup />
    <Alone />
  </div>,
);
