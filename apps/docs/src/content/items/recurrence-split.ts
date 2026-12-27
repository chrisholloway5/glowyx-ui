import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "recurrence-split",
  title: "Recurrence Split",
  description: "Cuts a repeat rule in two, for a change to one date and all that follow.",
  exports: ["SplitRecurrenceOptions", "SplitRecurrence", "splitRecurrence"],
} as const satisfies Item;
