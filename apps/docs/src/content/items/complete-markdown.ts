import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "complete-markdown",
  title: "Complete Markdown",
  description: "Closes what half-arrived Markdown has left open, and cuts it into blocks.",
  exports: ["completeMarkdown", "splitMarkdownBlocks"],
  size: {
    limit: 3_000,
    why: "It knows CommonMark's rules on emphasis, links, fences and lists, so that no Markdown engine has to be loaded for them.",
  },
} as const satisfies Item;
