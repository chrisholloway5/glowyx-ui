import type { Item } from "../item.ts";

// Without `exports`: the templates take the parts from their own file, and they stay out of glowyx-ui.
export default {
  kind: "lib",
  id: "settings-parts",
  title: "Settings Parts",
  description:
    "Titled panels that save themselves, with a footer, a status and a reason when locked.",
} as const satisfies Item;
