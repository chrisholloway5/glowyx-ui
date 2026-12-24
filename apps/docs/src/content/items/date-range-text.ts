import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "date-range-text",
  title: "Date Range Text",
  description:
    "Reads two dates out of one pasted text, and says how long a range is, for Date Range Field.",
} as const satisfies Item;
