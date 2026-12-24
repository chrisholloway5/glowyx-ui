import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "calendar-heatmap-days",
  title: "Calendar Heatmap Days",
  description: "The days of a calendar heatmap, their weeks and months, and where each key leads.",
} as const satisfies Item;
