import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-presses",
  title: "Data Grid Presses",
  description: "What keys and presses do on a cell of a Data Grid beside moving and marking.",
} as const satisfies Item;
