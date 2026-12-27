import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-left-text",
  title: "Use Left Text",
  description:
    "Takes the text that is left in the box of a field with chips or tags, at the right moment.",
} as const satisfies Item;
