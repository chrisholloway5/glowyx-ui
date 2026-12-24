import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "table-address",
  title: "Table Address",
  description: "Writes a table's state into a web address and reads it back, on a server too.",
  exports: [
    "TableAddressOptions",
    "TableAddressState",
    "TableSearch",
    "TableToSearchOptions",
    "tableFromSearch",
    "tableToSearch",
  ],
} as const satisfies Item;
