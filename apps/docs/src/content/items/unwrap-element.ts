import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "unwrap-element",
  title: "Unwrap Element",
  description:
    "Reads an element from a server component: without its wrapper, and with the component that draws it.",
} as const satisfies Item;
