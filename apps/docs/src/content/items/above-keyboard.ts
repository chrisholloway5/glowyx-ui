import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "above-keyboard",
  title: "Above Keyboard",
  description: "Keeps a fixed box in the part of the screen that a phone's keyboard leaves.",
} as const satisfies Item;
