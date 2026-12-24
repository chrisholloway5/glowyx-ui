import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-canvas",
  title: "Chart Canvas",
  description: "Draws thousands of points on a canvas in the same colours and shapes as the rest.",
  exports: [
    "CanvasPoint",
    "CanvasPointStyle",
    "ChartCanvasView",
    "ChartCanvasWatch",
    "DrawPointsOptions",
    "drawPoints",
    "findPoint",
    "resolveChartColor",
    "watchChartCanvas",
  ],
} as const satisfies Item;
