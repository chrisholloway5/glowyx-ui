import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "heading-id",
  title: "Heading Id",
  description: "Makes the id of a heading out of its words, in any language.",
  exports: ["headingId"],
} as const satisfies Item;
