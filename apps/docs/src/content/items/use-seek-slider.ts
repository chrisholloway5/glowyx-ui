import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-seek-slider",
  title: "Seek Slider",
  description: "Makes a slider go through a recording, with the steps and the words that needs.",
} as const satisfies Item;
