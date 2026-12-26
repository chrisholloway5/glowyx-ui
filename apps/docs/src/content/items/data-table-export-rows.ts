import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-table-export-rows",
  title: "Data Table Export Rows",
  description: "Which rows and columns of a data table go into a file, and the text of it.",
  exports: ["exportTable", "ExportTableOptions", "TableExportScope"],
} as const satisfies Item;
