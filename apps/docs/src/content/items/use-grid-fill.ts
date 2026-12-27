import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-grid-fill",
  title: "Use Grid Fill",
  description: "Fills cells of a Data Grid from those beside them, with keys or by dragging.",
} as const satisfies Item;
