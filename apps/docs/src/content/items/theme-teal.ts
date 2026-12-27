import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-teal",
  title: "Teal",
  description: "Teal on frost: fresh, calm and a little technical.",
  category: "themes",
  keywords: [
    "teal",
    "turquoise",
    "calm",
    "technical",
    "science",
    "health data",
    "developer platforms",
  ],
} as const satisfies Item;
