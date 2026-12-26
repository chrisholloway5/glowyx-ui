import type { Item } from "../item.ts";

// Without `exports`: the templates take the lists from their own file, and they stay out of glowyx-ui.
export default {
  kind: "lib",
  id: "sample-people-additions",
  title: "Sample People: additions",
  description:
    "What social screens need of the sample people: handles, presence, groups and times.",
} as const satisfies Item;
