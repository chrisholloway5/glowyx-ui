import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-cell",
  title: "Data Grid Cell",
  description: "One cell of a Data Grid, which draws only when something of its own changes.",
} as const satisfies Item;
