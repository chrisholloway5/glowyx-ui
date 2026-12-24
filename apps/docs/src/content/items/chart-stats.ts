import type { LibItem } from "../item.ts";

export default {
  id: "chart-stats",
  title: "Chart Statistics",
  kind: "lib",
  description: "Bins, quartiles, densities, trends and averages computed from raw values.",
  exports: [
    "Bin",
    "BinOptions",
    "bins",
    "cumulative",
    "cumulativeShare",
    "density",
    "densityBandwidth",
    "DensityOptions",
    "LinearTrend",
    "linearTrend",
    "movingAverage",
    "MovingAverageOptions",
    "percentile",
    "Quartiles",
    "quartiles",
    "QuartilesOptions",
    "smoothTrend",
  ],
  size: {
    limit: 3_000,
    why: "It holds ten separate functions, and an app only gets those that its charts import.",
  },
} as const satisfies LibItem;
