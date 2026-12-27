import type { Item } from "../item.ts";

// Without `exports`: the templates take it from its own file, and it stays out of glowyx-ui.
export default {
  kind: "lib",
  id: "print-area",
  title: "Print Area",
  description:
    "Prints one part of a page alone, on paper of the right size, in ink-saving colours.",
} as const satisfies Item;
