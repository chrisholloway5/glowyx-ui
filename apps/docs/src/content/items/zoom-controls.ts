import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "zoom-controls",
  title: "Zoom Controls",
  description: "Buttons to zoom in, zoom out and see everything, for large drawings.",
} as const satisfies Item;
