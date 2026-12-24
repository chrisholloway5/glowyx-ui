import type { Item } from "../item.ts";

// Without `exports`: code-block passes on the copy button, and the frame is for it alone.
export default {
  kind: "lib",
  id: "code-block-parts",
  title: "Code Block Parts",
  description: "What a code block runs in the browser: its copy button, and its frame.",
} as const satisfies Item;
