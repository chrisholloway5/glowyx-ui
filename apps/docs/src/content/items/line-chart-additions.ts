import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "line-chart-additions",
  title: "Line Chart on a frame",
  description:
    "Line Chart as it is drawn on a Chart Frame, for time axes, steps, forecasts, zones and names at the ends.",
  size: {
    limit: 3000,
    why: "It is most of a chart, and a chart's own file has 3000 B: forecast, gaps and zones cut the same lines into parts.",
  },
} as const satisfies Item;
