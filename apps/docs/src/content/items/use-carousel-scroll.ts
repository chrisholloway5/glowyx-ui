import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-carousel-scroll",
  title: "Carousel Scroll",
  description: "Keeps a row of slides that the browser scrolls in step with a number.",
} as const satisfies Item;
