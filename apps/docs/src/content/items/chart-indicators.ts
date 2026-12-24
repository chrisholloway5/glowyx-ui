import type { LibItem } from "../item.ts";

export default {
  id: "chart-indicators",
  title: "Chart Indicators",
  kind: "lib",
  description: "Averages, bands and strength figures for prices, as plain functions over rows.",
  exports: [
    "AverageConvergence",
    "averageConvergence",
    "averagedCandles",
    "Candle",
    "exponentialAverage",
    "PriceBand",
    "priceBands",
    "relativeStrength",
  ],
} as const satisfies LibItem;
