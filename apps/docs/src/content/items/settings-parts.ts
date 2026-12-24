import type { Item } from "../item.ts";

// Without `exports`: the templates take the parts from their own file, and they stay out of glowyx-ui.
export default {
  kind: "lib",
  id: "settings-parts",
  title: "Settings Parts",
  description:
    "Titled panels that save themselves, with a footer, a status and a reason when locked.",
  size: {
    limit: 4800,
    why: "Eight parts in one file, and a form that compares, saves, takes in newer values and asks before leaving.",
  },
} as const satisfies Item;
