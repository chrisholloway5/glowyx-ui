import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "measure-scale",
  title: "Measure Scale",
  description: "Places a value, its target and its bands on a line or an arc.",
  exports: ["MeasureBand"],
} as const satisfies Item;
