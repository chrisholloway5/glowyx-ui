import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "tile-map-tiles",
  title: "Tile Map Tiles",
  description: "The squares or hexagons of a Tile Map, with their codes and values.",
} as const satisfies Item;
