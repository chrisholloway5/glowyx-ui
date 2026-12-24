import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-scale-legend",
  title: "Chart Scale Legend",
  description: "The key to a colour scale: its steps with the numbers where they change.",
} as const satisfies Item;
