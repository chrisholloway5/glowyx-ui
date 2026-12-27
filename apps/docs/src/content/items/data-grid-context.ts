import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-context",
  title: "Data Grid Context",
  description: "Lets a part inside a Data Grid read what is marked, and change cells.",
  exports: ["useDataGrid", "useDataGridState"],
} as const satisfies Item;
