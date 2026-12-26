import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "date-picker-parts",
  title: "Date Picker Parts",
  description: "The popup of the date pickers, and how a field and its popup work as one control.",
  size: {
    limit: 2600,
    why: "It is the popup, the field that is all button and the way of the focus between the two, once for all date pickers.",
  },
} as const satisfies Item;
