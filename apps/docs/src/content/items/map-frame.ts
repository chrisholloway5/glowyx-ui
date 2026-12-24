import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "map-frame",
  title: "Map Frame",
  description: "The land, the zoom and the slider that the data maps share.",
} as const satisfies Item;
