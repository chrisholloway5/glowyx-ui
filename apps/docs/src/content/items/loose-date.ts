import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "loose-date",
  title: "Loose Date",
  description: "Reads dates the way people write them, tomorrow or next friday, in many languages.",
  exports: ["LooseDateReading", "ParseLooseDateOptions", "parseLooseDate"],
  size: {
    limit: 2900,
    why: "It makes the words of any language from Intl, and reads weekdays, distances, periods and times in both orders.",
  },
} as const satisfies Item;
