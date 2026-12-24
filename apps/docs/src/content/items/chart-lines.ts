import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-lines",
  title: "Chart Lines",
  description: "The lines and areas inside a chart, shared by every chart that draws them.",
  exports: ["ChartAreas", "ChartAreasProps", "ChartLines", "ChartLinesProps"],
} as const satisfies Item;
