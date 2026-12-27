import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "carousel-stops",
  title: "Carousel Stops",
  description: "Works out where a row of slides comes to rest, and which slide is there.",
} as const satisfies Item;
