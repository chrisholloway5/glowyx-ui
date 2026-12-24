import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "time-zone-select-data",
  title: "Time zone places",
  description: "The country and the short names of each time zone, for Time Zone Select.",
  size: {
    limit: 5000,
    why: "It is a table: 418 zones with their countries, which no browser gives in one form.",
  },
} as const satisfies Item;
