import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "marimekko-layout",
  title: "Marimekko Layout",
  description: "Divides an area among columns and their parts, and finds places for their names.",
} as const satisfies Item;
