import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-context",
  title: "Chart Context",
  description: "What a chart tells the parts inside it: places, rows, series and scales.",
  exports: [
    "ChartActiveView",
    "ChartAxisSide",
    "ChartContribution",
    "ChartDetail",
    "ChartFrameMark",
    "ChartFrameView",
    "ChartGivenDetail",
    "ChartGroupValue",
    "ChartHandle",
    "ChartIndexTick",
    "ChartPanelValue",
    "ChartSeriesView",
    "ChartSwatchKind",
    "ChartTick",
    "useChartActive",
    "useChartFrame",
  ],
} as const satisfies Item;
