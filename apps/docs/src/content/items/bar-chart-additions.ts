import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "bar-chart-additions",
  title: "Bar Chart on a Chart Frame",
  description: "Draws a Bar Chart that has labels, goals, earlier values or bars to pick.",
  size: {
    limit: 4_000,
    why: "It is the larger half of Bar Chart, which would otherwise hold two charts in one file.",
  },
} as const satisfies Item;
