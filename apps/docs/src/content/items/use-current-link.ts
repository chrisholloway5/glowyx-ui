import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-current-link",
  title: "useCurrentLink",
  description:
    "Finds out which link of a group is the current page, and lets its mark slide there.",
} as const satisfies Item;
