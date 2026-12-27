import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-box",
  title: "Data Grid Box",
  description: "Measures the box that the rows of a Data Grid scroll in.",
} as const satisfies Item;
