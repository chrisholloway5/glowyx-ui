import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "region-search",
  title: "Region Search",
  description:
    "Finds a country or a currency by its name in any language, its code or an older name.",
} as const satisfies Item;
