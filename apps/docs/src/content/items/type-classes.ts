import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "type-classes",
  title: "Type Classes",
  description:
    "The class tables for size, weight, tone, wrap and figures that the text parts share.",
  exports: ["textClasses", "textLines", "TextLook"],
} as const satisfies Item;
