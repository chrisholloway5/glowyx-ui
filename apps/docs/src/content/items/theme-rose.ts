import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-rose",
  title: "Rose",
  description: "Rose on a faint blush, with a soft shadow and round corners.",
  category: "themes",
  keywords: ["rose", "pink", "blush", "beauty", "weddings", "wellbeing", "lifestyle shop"],
  notes: [
    {
      id: "delete-button",
      title: "Beside a button that deletes",
      text: "Rose stands close to the red of danger, so the main button looks much like one that deletes. Give the one that deletes an outline, and nobody takes one for the other.",
      lang: "css",
      code: '[data-slot="button"] {\n  --glowyx-button-danger-fill: var(--background);\n  --glowyx-button-danger-text: var(--destructive);\n  --glowyx-button-danger-line: inset 0 0 0 1px var(--destructive);\n}',
    },
  ],
} as const satisfies Item;
