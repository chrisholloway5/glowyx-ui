import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "late-popover",
  title: "Late Popover",
  description:
    "A Popover that comes after the page, for a word of explanation that most people never open.",
} as const satisfies Item;
