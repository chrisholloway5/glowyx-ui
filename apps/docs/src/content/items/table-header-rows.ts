import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "table-header-rows",
  title: "Table Header Rows",
  description: "Lays out the header of a table whose columns share headers, in rows of cells.",
} as const satisfies Item;
