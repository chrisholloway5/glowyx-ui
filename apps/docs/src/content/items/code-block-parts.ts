import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "code-block-parts",
  title: "Code Block Parts",
  description: "What a code block runs in the browser: its copy button, and its frame.",
  exports: ["CodeBlockCopy", "CodeBlockCopyOwnProps", "CodeBlockCopyProps"],
} as const satisfies Item;
