import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "config-matrix-row",
  title: "Configuration Matrix Row",
  description: "One setting of Configuration Matrix in every place.",
} as const satisfies Item;
