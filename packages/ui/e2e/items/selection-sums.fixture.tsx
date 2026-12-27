import { type DataColumn, DataGrid, DataGridStatus, SelectionSums, useDataTable } from "glowyx-ui";
import { createRoot } from "react-dom/client";

interface Row {
  id: string;
  [column: string]: string | number;
}
const names = ["A", "B", "C", "D", "E"];
const rows = Array.from({ length: 40_000 }, (_, at): Row => {
  const row: Row = { id: String(at) };
  for (const [place, name] of names.entries()) row[name] = at + place / 4;
  return row;
});
const columns: DataColumn<Row>[] = names.map((name) => ({ id: name, header: name, width: 100 }));

function Sheet() {
  const table = useDataTable({
    rows,
    columns,
    getRowId: ({ id }) => id,
    defaultState: { pageSize: "all" },
  });
  return (
    <DataGrid table={table} label="Sheet" height={300} locale="en-US">
      <DataGridStatus locale="en-US">
        <SelectionSums locale="en-US" />
      </DataGridStatus>
    </DataGrid>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ width: "min(600px, 100%)", fontFamily: "Arial" }}>
    <Sheet />
    <p>Below</p>
  </div>,
);
