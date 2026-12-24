import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "near-control",
  title: "Near Control",
  description: "The CSS condition for hovering or focusing the link or button around a text.",
  exports: ["nearControl", "nearControlHover"],
} as const satisfies Item;
