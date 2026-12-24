import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-export-csv",
  title: "Chart Export CSV",
  description: "Writes the numbers of a chart as comma-separated text.",
  exports: ["chartToCsv", "ChartNumbers", "ChartToCsvOptions"],
} as const satisfies Item;
