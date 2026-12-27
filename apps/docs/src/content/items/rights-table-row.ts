import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "rights-table-row",
  title: "Rights Table Row",
  description: "One right of a Rights Table, drawn again only when what it shows has changed.",
} as const satisfies Item;
