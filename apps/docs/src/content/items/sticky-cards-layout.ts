import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "sticky-cards-layout",
  title: "Sticky Cards Layout",
  description: "Where the cards of a pile are held, what covers them, and what is cut off them.",
} as const satisfies Item;
