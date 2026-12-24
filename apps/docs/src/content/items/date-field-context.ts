import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "date-field-context",
  title: "Date Field Context",
  description:
    "What a date field tells the button in it that opens a calendar: whether it is out of use.",
} as const satisfies Item;
