import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "correlations",
  title: "Correlations",
  description: "How strongly measures move together, worked out from rows of data.",
  exports: ["correlations", "Correlations", "CorrelationsOptions", "CorrelationKey"],
} as const satisfies Item;
