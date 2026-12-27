import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-handle",
  title: "Data Grid Handle",
  description: "What can be done with a Data Grid from outside, as one object that never changes.",
} as const satisfies Item;
