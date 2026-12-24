import type { Item } from "../item.ts";

// Without `exports`: the templates take it from its own file, and it stays out of glowyx-ui.
export default {
  kind: "lib",
  id: "structured-data",
  title: "Structured Data",
  description: "Tells search engines what the page is about, from the same facts people read.",
  size: {
    limit: 3000,
    why: "It holds seven functions, each for one kind of page. An app brings those it uses, at about 1 kB with the first.",
  },
} as const satisfies Item;
