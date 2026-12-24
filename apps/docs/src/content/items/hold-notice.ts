import type { Item } from "../item.ts";

// Without `exports`: the booking templates take it from its own file, and it stays out of glowyx-ui.
export default {
  kind: "lib",
  id: "hold-notice",
  title: "Hold Notice",
  description:
    "Says until when seats, a table or a time are kept for you, and lets you have longer.",
} as const satisfies Item;
