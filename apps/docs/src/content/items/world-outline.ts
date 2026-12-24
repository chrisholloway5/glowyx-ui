import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "world-outline",
  title: "World Outline",
  description: "The land of the world as one SVG path, for maps that load nothing.",
  size: {
    limit: 13_500,
    why: "It is the land itself: the coasts of the world and its islands. Only maps that draw land as shapes load it.",
  },
} as const satisfies Item;
