import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "time-range-text",
  title: "Time Range Text",
  description:
    "Reads two times out of one text, and says how long it is between them, for Time Range Field.",
} as const satisfies Item;
