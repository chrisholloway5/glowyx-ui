import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-selection-layer",
  title: "Chart Selection Layer",
  description:
    "Draws the boxes of a selection over a plot, pales what is outside, and counts what is in.",
} as const satisfies Item;
