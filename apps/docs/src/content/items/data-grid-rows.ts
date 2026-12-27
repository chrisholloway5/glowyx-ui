import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-rows",
  title: "Data Grid Rows",
  description:
    "Keeps the rows, the focus and the marks of a Data Grid still while its rows change.",
} as const satisfies Item;
