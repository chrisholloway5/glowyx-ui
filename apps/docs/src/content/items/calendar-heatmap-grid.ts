import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "calendar-heatmap-grid",
  title: "Calendar Heatmap Grid",
  description: "The cells of a calendar heatmap, in weeks or in months, with their names.",
} as const satisfies Item;
