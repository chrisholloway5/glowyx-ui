import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "overlay-frame",
  title: "Overlay Frame",
  description: "The fixed head, scrolling body and fixed foot that all windows share.",
} as const satisfies Item;
