import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "date-time-picker-value",
  title: "Date Time Picker Value",
  description:
    "Limits, steps and the days on which the clocks change, for a date and a time as one value.",
} as const satisfies Item;
