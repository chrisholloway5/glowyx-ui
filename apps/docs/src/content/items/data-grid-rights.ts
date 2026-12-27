import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-rights",
  title: "Data Grid Rights",
  description:
    "Which editor a column has, whether a cell can be changed and what is wrong with it.",
} as const satisfies Item;
