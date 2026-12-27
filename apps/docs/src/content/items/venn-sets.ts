import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "venn-sets",
  title: "Venn Sets",
  description: "Counts what is in exactly these sets, and cuts numbers that can't be.",
} as const satisfies Item;
