import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-figure",
  title: "Chart Figure",
  description: "What surrounds every chart: its name, its words, its hidden table and its states.",
  exports: ["ChartFigureProps", "ChartTableView"],
} as const satisfies Item;
