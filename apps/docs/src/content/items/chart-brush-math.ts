import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-brush-math",
  title: "Chart Brush Math",
  description:
    "Which rows a stretch of a chart holds, what a key means in it, and what a preset shows.",
} as const satisfies Item;
