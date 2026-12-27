import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "time-grid-rows",
  title: "Time Grid Rows",
  description: "The sums of Time Grid: its slots, closed hours and the days the clocks change.",
} as const satisfies Item;
