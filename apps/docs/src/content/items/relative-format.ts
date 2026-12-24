import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "relative-format",
  title: "Relative Format",
  description: "Says yesterday, 3 hours ago or in 2 weeks for a moment or a day, in any language.",
  exports: [
    "RelativeChangeOptions",
    "FormatRelativeTimeOptions",
    "DayLabelOptions",
    "GroupByDayOptions",
    "DayGroup",
    "formatRelativeTime",
    "nextRelativeChange",
    "dayLabel",
    "groupByDay",
  ],
} as const satisfies Item;
