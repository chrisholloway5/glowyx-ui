import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "bump-chart-ranks",
  title: "Bump Chart Ranks",
  description:
    "Places in a ranking, the lines they are drawn on, and ribbons as thick as their values.",
} as const satisfies Item;
