import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "date-time-picker-times",
  title: "Date Time Picker Times",
  description: "A calendar with the times of a day beside it, for the pieces that ask for both.",
} as const satisfies Item;
