import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "effect-numbers",
  title: "Effect numbers",
  description: "Makes the speeds, lengths and seconds an effect is given safe to calculate with.",
} as const satisfies Item;
