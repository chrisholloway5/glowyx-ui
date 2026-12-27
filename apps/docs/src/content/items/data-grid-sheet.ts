import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-sheet",
  title: "Data Grid Sheet",
  description: "The header and the rows of a Data Grid, those that are in view.",
} as const satisfies Item;
