import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "text-hue",
  title: "Text Hue",
  description: "Picks one of eight checked colours for a word or a person, always the same one.",
  exports: ["hueFor", "hueClasses", "Hue"],
} as const satisfies Item;
