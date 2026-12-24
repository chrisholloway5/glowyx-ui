import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-row-names",
  title: "Chart Row Names",
  description: "What a chart calls its rows, for one that writes a table of its own.",
} as const satisfies Item;
