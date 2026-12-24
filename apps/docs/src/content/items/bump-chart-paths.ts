import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "bump-chart-paths",
  title: "Bump Chart Paths",
  description:
    "The ways of a ranking's lines and ribbons, how they fade in and out, and which one is nearest.",
} as const satisfies Item;
