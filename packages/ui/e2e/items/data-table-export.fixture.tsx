import { type DataColumn, DataTableExport, useDataTable } from "glowyx-ui";
import { createRoot } from "react-dom/client";

// The page stays as the dialog would find it.
window.print = () => {};

const rows = Array.from({ length: 150 }, (_, i) => ({ id: `${i + 1}`, room: `Room ${i + 1}` }));
const columns: DataColumn<(typeof rows)[number]>[] = [
  { id: "room", header: "Room" },
  {
    id: "note",
    header: "Note",
    value: () => "",
    cell: ({ id }) => (id === "150" ? <b style={{ color: "#10a010" }}>last</b> : null),
  },
];

function Page() {
  const table = useDataTable({ rows, columns, getRowId: ({ id }) => id });
  return (
    <div style={{ display: "flex", height: 300, overflow: "auto" }}>
      <p style={{ color: "#a01010" }}>The rest of the page</p>
      <DataTableExport table={table} fileName="rooms" />
    </div>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
