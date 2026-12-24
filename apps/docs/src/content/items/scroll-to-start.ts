import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "scroll-to-start",
  title: "Scroll to Start",
  description: "Scrolls a page or an area to its start, from far away without a long blur.",
} as const satisfies Item;
