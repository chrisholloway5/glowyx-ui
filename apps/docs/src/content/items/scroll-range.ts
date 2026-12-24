import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "scroll-range",
  title: "Scroll Range",
  description: "Turns the place of an element on the screen into a number from 0 to 1.",
  exports: ["rangeProgress", "findScroller", "ScrollEdge"],
} as const satisfies Item;
