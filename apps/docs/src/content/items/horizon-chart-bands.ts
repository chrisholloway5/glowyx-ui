import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "horizon-chart-bands",
  title: "Horizon Chart Bands",
  description: "How a Horizon Chart cuts its values into bands and folds its rows.",
} as const satisfies Item;
