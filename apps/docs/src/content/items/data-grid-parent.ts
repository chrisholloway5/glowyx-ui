import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-parent",
  title: "Data Grid Parent",
  description: "Gives the parts inside a Data Grid the grid that is around them.",
} as const satisfies Item;
