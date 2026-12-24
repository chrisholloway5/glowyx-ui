import type { Item } from "../item.ts";

// Without `exports`: the templates take the people from their own file, and they stay out of glowyx-ui.
export default {
  kind: "lib",
  id: "sample-people",
  title: "Sample People",
  description: "Twenty-four invented people with roles, teams and avatars for app templates.",
} as const satisfies Item;
