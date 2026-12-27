import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-terminal",
  title: "Terminal Green",
  description: "Phosphor green on black glass; by day, the green of old listing paper.",
  category: "themes",
  keywords: [
    "terminal",
    "phosphor",
    "matrix",
    "retro",
    "developer",
    "command line",
    "square corners",
  ],
} as const satisfies Item;
