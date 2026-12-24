import { type DataColumn, DataTableFilters, useDataTable } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type filters from "../content/items/data-table-filters.ts";

const rows = ["Open", "Paid", "Late", "Paid"].map((status, index) => ({
  id: String(index),
  name: `Order ${index + 1}`,
  total: 20 * (index + 1),
  day: `2026-03-0${index + 1}`,
  status,
  gift: index === 1,
}));
type Row = (typeof rows)[number];

const columns: Record<"text" | "number" | "date" | "choice" | "boolean", DataColumn<Row>> = {
  text: { id: "name", header: "Name", filter: "text" },
  number: { id: "total", header: "Total", filter: "number" },
  date: { id: "day", header: "Day", filter: "date" },
  choice: { id: "status", header: "Status", filter: "choice" },
  boolean: { id: "gift", header: "Gift", filter: "boolean" },
};
const on = {
  text: { operator: "contains", value: "2" },
  number: { operator: "between", value: [20, 60] },
  date: { operator: "from", value: "2026-03-02" },
  choice: { operator: "is", value: ["Paid"] },
  boolean: { operator: "is", value: true },
};
/** Never comes. */
const loadForever = () => new Promise<never>(() => {});

export default function DataTableFiltersVariant({
  layout,
  kind,
  size,
  state,
}: CombinationOf<typeof filters>) {
  const column = columns[kind];
  const table = useDataTable({
    rows,
    columns: [column],
    getRowId: (row) => row.id,
    defaultState: {
      filters: state === "active" ? [{ id: "on", field: column.id, ...on[kind] }] : [],
    },
  });
  return (
    <div className={layout === "panel" ? "w-56" : "w-64"}>
      <DataTableFilters
        table={table}
        label={`${layout}, ${kind}, ${size}, ${state}`}
        layout={layout}
        collapse="never"
        size={size}
        disabled={state === "disabled"}
        loadOptions={state === "loading-options" ? { [column.id]: loadForever } : undefined}
      />
    </div>
  );
}
