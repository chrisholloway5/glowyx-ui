import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "land-dots",
  title: "Land Dots",
  description: "The land of the world as a grid of dots, for maps that load nothing.",
  size: {
    limit: 3200,
    why: "The land itself is 1.3 kB of it: one bit for each of 24,000 places. Only maps with dots load it.",
  },
} as const satisfies Item;
