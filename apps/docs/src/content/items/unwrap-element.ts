import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "unwrap-element",
  title: "Unwrap Element",
  description: "Gives an element from a server component without the wrapper it can arrive in.",
} as const satisfies Item;
