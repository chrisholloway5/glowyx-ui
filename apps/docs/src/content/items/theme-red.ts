import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-red",
  title: "Red",
  description: "A confident red with neutral greys around it.",
  category: "themes",
  keywords: ["red", "crimson", "news", "sport", "cars", "emergency services"],
  notes: [
    {
      id: "delete-button",
      title: "Beside a button that deletes",
      text: "Red is also the colour of danger, so the main button looks much like one that deletes. Give the one that deletes an outline, and nobody takes one for the other.",
      lang: "css",
      code: '[data-slot="button"] {\n  --glowyx-button-danger-fill: var(--background);\n  --glowyx-button-danger-text: var(--destructive);\n  --glowyx-button-danger-line: inset 0 0 0 1px var(--destructive);\n}',
    },
  ],
} as const satisfies Item;
