import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "card-classes",
  title: "Card classes",
  description: "The look of a card's root, shared by Card and the effects that are cards.",
} as const satisfies Item;
