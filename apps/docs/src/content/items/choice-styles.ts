import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "choice-styles",
  title: "Choice Styles",
  description: "Classes shared by cards, chips and rows a person picks from.",
  exports: ["choiceClasses"],
} as const satisfies Item;
