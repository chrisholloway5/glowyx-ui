import { applyGridChanges, type DataColumn, DataGrid, useDataTable } from "glowyx-ui";
import { useState } from "react";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/data-grid.ts";

const start = [
  { id: "1", name: "Oak stool", price: 89, stock: 14 },
  { id: "2", name: "Reading lamp", price: 54.5, stock: 3 },
  { id: "3", name: "Tea tray", price: 31.9, stock: -1 },
  { id: "4", name: "Door mat", price: 24.9, stock: 58 },
];
type Product = (typeof start)[number];

const columns: DataColumn<Product>[] = [
  { id: "name", header: "Product", rowHeader: true, width: 120 },
  { id: "price", header: "Price", edit: "number", align: "end", sortable: true, width: 90 },
  {
    id: "stock",
    header: "Stock",
    edit: "number",
    align: "end",
    width: 80,
    validate: (value) => (Number(value) < 0 ? "Never below 0" : undefined),
  },
];
const getRowId = ({ id }: Product) => id;

export default function DataGridVariant({
  size,
  lines,
  selection,
  state,
}: CombinationOf<typeof entry>) {
  const [rows, setRows] = useState(state === "loading" || state === "empty" ? [] : start);
  const table = useDataTable({ rows, columns, getRowId, defaultState: { pageSize: "all" } });
  return (
    <DataGrid
      table={table}
      label={`${size}, ${lines}, ${selection}, ${state}`}
      size={size}
      lines={lines}
      selection={selection}
      rowNumbers={selection !== "cell"}
      readOnly={state === "read-only"}
      loading={state === "loading"}
      error={state === "error" ? "The list couldn't be loaded." : undefined}
      onCellsChange={(changes) => setRows((last) => applyGridChanges(last, changes, getRowId))}
      height="14rem"
      className="w-80 max-w-full"
    />
  );
}
