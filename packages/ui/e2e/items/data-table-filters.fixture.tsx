import { ActiveFilters, type DataColumn, DataTableFilters, useDataTable } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const names = ["Birch", "Alder", "Willow", "Hazel", "Rowan", "Maple", "Aspen", "Linden", "Elm"];
const rows = Array.from({ length: 40 }, (_, index) => ({
  id: `${index}`,
  room: index < 30 ? `Room ${index + 10}` : "Hall",
  tree: names[index % names.length] as string,
  seats: index,
}));
const columns: DataColumn<(typeof rows)[number]>[] = [
  { id: "room", header: "Room", filter: "choice" },
  { id: "tree", header: "Tree", filter: "text" },
  { id: "seats", header: "Seats", filter: "number" },
];

function Rooms({ width }: { width: number }) {
  const table = useDataTable({ rows, columns, getRowId: (row) => row.id });
  return (
    <div id={`w${width}`} style={{ width, display: "grid", gap: 8 }}>
      <DataTableFilters table={table} />
      <ActiveFilters table={table} />
      <output>{table.rowCount}</output>
    </div>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ display: "grid", gap: 40 }}>
    <Rooms width={600} />
    <Rooms width={320} />
  </div>,
);
