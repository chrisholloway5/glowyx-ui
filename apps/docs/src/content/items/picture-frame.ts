import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "picture-frame",
  title: "Picture Frame",
  description: "The shades, the light and the svg that every drawn sample picture is made of.",
} as const satisfies Item;
