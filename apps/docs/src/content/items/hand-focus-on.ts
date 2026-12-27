import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "hand-focus-on",
  title: "Hand Focus On",
  description: "Gives the focus to what follows when the box that holds it goes.",
} as const satisfies Item;
