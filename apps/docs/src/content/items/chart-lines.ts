import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-lines",
  title: "Chart Lines",
  description: "The lines and areas inside a chart, lines of your own, and names at their ends.",
  exports: [
    "ChartAreas",
    "ChartAreasProps",
    "ChartEndLabels",
    "ChartEndLabelsProps",
    "ChartLines",
    "ChartLinesProps",
    "ChartPath",
    "ChartPathProps",
  ],
  size: {
    limit: 4_200,
    why: "Lines, areas, stacks, paths of your own and the names at their ends share one geometry, and an app that draws only lines bundles only those.",
  },
} as const satisfies Item;
