import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "unit-data",
  title: "Unit Data",
  description: "Units of mass, length, volume, storage, time and heat, and how to convert them.",
  exports: ["unitSets", "convertUnit", "unitLabel", "formatUnit", "UnitDefinition", "UnitPlurals"],
} as const satisfies Item;
