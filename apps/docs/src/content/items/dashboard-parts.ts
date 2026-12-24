import type { Item } from "../item.ts";

// Without `exports`: the templates take the parts from their own file, and they stay out of glowyx-ui.
export default {
  kind: "lib",
  id: "dashboard-parts",
  title: "Dashboard Parts",
  description: "The frame, grid, cards and freshness note that every dashboard here is made of.",
  size: {
    limit: 4300,
    why: "It is the frame, the head, the grid, the card with its states and the freshness note, which no dashboard uses apart.",
  },
} as const satisfies Item;
