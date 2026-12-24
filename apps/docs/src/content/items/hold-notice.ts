import type { Item } from "../item.ts";

// Without `exports`: the booking templates take it from its own file, and it stays out of glowyx-ui.
export default {
  kind: "lib",
  id: "hold-notice",
  title: "Hold Notice",
  description:
    "Says until when seats, a table or a time are kept for you, and lets you have longer.",
  size: {
    limit: 3000,
    why: "It is a whole component, with the words and the messages of five states, and keeps to a component's limit. It is shared code only because it has no page.",
  },
} as const satisfies Item;
