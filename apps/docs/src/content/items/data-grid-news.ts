import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "data-grid-news",
  title: "Data Grid News",
  description: "Tells where somebody is in a Data Grid, and says how much is marked.",
} as const satisfies Item;
