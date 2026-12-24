import type { Item } from "../item.ts";

// Without `exports`: the templates take it from its own file, and it stays out of glowyx-ui.
export default {
  kind: "lib",
  id: "page-look",
  title: "Page Look",
  description: "Gives one page its own colours, corners and typefaces, in light and in dark.",
} as const satisfies Item;
