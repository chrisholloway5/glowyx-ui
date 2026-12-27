import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "drill-bar-chart-tree",
  title: "Drill-Down Bar Chart Tree",
  description: "The levels of a drill-down bar chart: summed, sorted, folded and loaded.",
} as const satisfies Item;
