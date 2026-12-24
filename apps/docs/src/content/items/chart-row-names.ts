import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-row-names",
  title: "Chart Row Names",
  description:
    "What a chart calls its rows and how it orders them, for a table or a sum of its own.",
} as const satisfies Item;
