import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "tile-map-layouts",
  title: "Tile Map Layouts",
  description:
    "Where the tiles of a Tile Map lie, for the United States, Europe or your own places.",
  exports: ["TileLayoutName", "TilePlace", "tileLayouts"],
} as const satisfies Item;
