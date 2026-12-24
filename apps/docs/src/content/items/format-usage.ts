import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "format-usage",
  title: "Format Usage",
  description: "Writes token counts, durations and small amounts of money short and readable.",
  exports: [
    "formatCost",
    "formatElapsed",
    "formatTokens",
    "FormatLimitOptions",
    "FormatUsageOptions",
  ],
} as const satisfies Item;
