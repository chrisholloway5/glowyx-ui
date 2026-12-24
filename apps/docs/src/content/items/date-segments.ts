import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "date-segments",
  title: "Date Segments",
  description: "The sums behind a date or a time typed part by part, some of them still missing.",
  exports: ["DateSegmentParts", "DateSegmentProblem", "DateSegmentRules", "DateSegmentRun"],
  size: {
    limit: 3600,
    why: "Limits, steps, pasted texts, the letters of months and of AM and PM, and the direction of digits in every language: each field of parts needs all of it.",
  },
} as const satisfies Item;
