import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "call-grid-seats",
  title: "Call Grid Seats",
  description: "Decides who has which place in a call, and how many columns the tiles make.",
} as const satisfies Item;
