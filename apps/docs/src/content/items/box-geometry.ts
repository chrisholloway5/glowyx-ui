import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "box-geometry",
  title: "Box Geometry",
  description: "Moves, resizes and turns rectangles within limits, for cropping and marking.",
} as const satisfies Item;
