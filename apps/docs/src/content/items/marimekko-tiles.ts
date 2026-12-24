import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "marimekko-tiles",
  title: "Marimekko Tiles",
  description: "The parts of columns of different widths, which CSS lays down in a narrow place.",
} as const satisfies Item;
