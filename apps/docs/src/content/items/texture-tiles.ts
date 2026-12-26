import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "texture-tiles",
  title: "Texture Tiles",
  description: "Small pictures of grain, flecks and fibres that repeat without a seam.",
} as const satisfies Item;
