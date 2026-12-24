import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "sphere",
  title: "Sphere",
  description: "Turns places on a globe into points on a screen.",
} as const satisfies Item;
