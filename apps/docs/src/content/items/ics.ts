import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "ics",
  title: "ICS",
  description: "Writes calendar files that every calendar app opens.",
  exports: ["IcsPerson", "IcsEvent", "IcsOptions", "toIcs", "icsBlob"],
  size: {
    limit: 2900,
    why: "An event that repeats needs its time zone described in the file, with each change of the clocks.",
  },
} as const satisfies Item;
