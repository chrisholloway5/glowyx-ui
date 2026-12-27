import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "missing-data-math",
  title: "Missing Data Math",
  description: "Which values of a table are missing, and which gaps come together.",
  exports: [
    "isMissingValue",
    "MissingColumn",
    "MissingData",
    "missingData",
    "isHole",
    "missingOrder",
    "missingStrips",
  ],
} as const satisfies Item;
