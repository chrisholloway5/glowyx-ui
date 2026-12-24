import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "trace-chart-rows",
  title: "Trace Chart Rows",
  description:
    "The rows of a trace, a time axis whose long pauses may be folded, and its ticks and times.",
} as const satisfies Item;
