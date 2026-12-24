import type { Item } from "../item.ts";

// Without `exports`: the templates take it from its own file, and it stays out of glowyx-ui.
export default {
  kind: "lib",
  id: "site-page",
  title: "Site Page",
  description:
    "The frame of a whole web page: skip link, header, one main, footer, and the page's look.",
} as const satisfies Item;
